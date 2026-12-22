import {
  AlertCircle,
  Archive,
  CalendarClock,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  Columns3,
  Edit3,
  Lock,
  MessageSquare,
  Play,
  Plus,
  Table2,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  acceptCouncilTask,
  addTaskComment,
  approveCompletedTask,
  cancelCouncilTask,
  createCouncilTask,
  deleteCouncilTask,
  reopenCouncilTaskWithReason,
  submitCouncilTaskForReview,
  subscribeTaskComments,
  updateCouncilTask,
  updateCouncilTaskStatus,
  updateTaskDeliverable,
  updateTaskMilestones,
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
  TaskCapability,
  TaskComment,
  TaskForce,
  TaskMilestone,
  TaskPrefill,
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
import {
  type ActiveTaskCapabilitiesSummary,
  buildActionRequiredQueue,
  calcTaskMilestoneProgress,
  canCancelTask,
  canHardDeleteTask,
  getAllowedNextTaskStatuses,
  isTaskActiveStatus,
  isTaskParticipant,
} from '../utils/taskWorkflow';
import { groupTasksByTimeline } from '../utils/taskTimeline';
import { CommitteeMarker } from './CommitteeMarker';
import { useConfirm } from './ConfirmDialog';
import { ContextHelpButton } from './ContextHelpButton';
import { ContextualWorkflowBar } from './ContextualWorkflowBar';
import { CoordinatorDeskPanel } from './CoordinatorDeskPanel';
import { SectionVisualBanner } from './SectionVisualBanner';
import { TaskCardItem, TASK_PRIORITY_LABELS } from './tasks/TaskCardItem';
import { TaskDetailModal } from './tasks/TaskDetailModal';
import { TaskEditorModal, type AssignableTaskMember } from './tasks/TaskEditorModal';
import { useToast } from './ToastProvider';

const TASKS_VIEW_STORAGE_KEY = 'itsu_tasks_view_mode';

function readStoredTasksView(): 'board' | 'table' | 'timeline' {
  if (typeof window === 'undefined') return 'board';
  try {
    const val = window.localStorage.getItem(TASKS_VIEW_STORAGE_KEY);
    if (val === 'board' || val === 'table' || val === 'timeline') return val;
  } catch {
    // ignore storage errors
  }
  return 'board';
}

interface TasksSectionProps {
  tasks: CouncilTask[];
  committees: Committee[];
  taskForces?: TaskForce[];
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
  initialFocusedTaskId?: string | null;
  onClearFocusedTask?: () => void;
  taskPrefill?: TaskPrefill | null;
  onClearTaskPrefill?: () => void;
  taskCapabilities?: ActiveTaskCapabilitiesSummary;
  hasMoreTasks?: boolean;
  onLoadMoreTasks?: () => void;
  onRequireAuth: () => void;
  onNavigate?: (section: NavSection) => void;
}

const STATUS_COLUMNS: { status: TaskStatus; title: string; subtitle: string }[] = [
  {
    status: 'pending',
    title: 'قيد الإعداد',
    subtitle: 'المهام المسندة بانتظار استلام المكلف وبدء التنفيذ',
  },
  {
    status: 'in_progress',
    title: 'قيد التنفيذ',
    subtitle: 'المهام الجاري العمل عليها فعلياً',
  },
  {
    status: 'submitted_review',
    title: 'بانتظار الاعتماد',
    subtitle: 'مخرجات مسلّمة من الفريق وتنتظر اعتماد القيادة',
  },
  {
    status: 'completed',
    title: 'مكتملة ومعتمدة',
    subtitle: 'المهام التي تم إنجازها واعتمادها رسمياً',
  },
];

export function TasksSection({
  tasks,
  committees,
  taskForces = [],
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
  initialFocusedTaskId,
  onClearFocusedTask,
  taskPrefill = null,
  onClearTaskPrefill,
  hasMoreTasks = false,
  onLoadMoreTasks,
  onRequireAuth,
  onNavigate,
}: TasksSectionProps) {
  const confirm = useConfirm();
  const toast = useToast();
  const [viewMode, setViewMode] = useState<'board' | 'table' | 'timeline'>(() =>
    readStoredTasksView()
  );
  const handleChangeViewMode = (mode: 'board' | 'table' | 'timeline') => {
    setViewMode(mode);
    try {
      window.localStorage.setItem(TASKS_VIEW_STORAGE_KEY, mode);
    } catch {
      // ignore storage errors
    }
  };
  const [scopeFilter, setScopeFilter] = useState<'all' | 'mine' | 'my_committee'>('all');
  const [showCoordinatorDesk, setShowCoordinatorDesk] = useState(false);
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
  const [coAssigneeUids, setCoAssigneeUids] = useState<string[]>([]);
  const [grantedCapability, setGrantedCapability] = useState<TaskCapability>('none');
  const [dueDate, setDueDate] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('high');
  const [taskStatus, setTaskStatus] = useState<TaskStatus>('pending');
  const [milestones, setMilestones] = useState<TaskMilestone[]>([]);
  const [taskForceId, setTaskForceId] = useState('');
  const [linkedEventId, setLinkedEventId] = useState('');
  const [linkedInitiativeId, setLinkedInitiativeId] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [detailTaskId, setDetailTaskId] = useState<string | null>(null);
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
  const [milestoneBusy, setMilestoneBusy] = useState(false);
  const [reopenBusy, setReopenBusy] = useState(false);
  const [lifecycleBusy, setLifecycleBusy] = useState(false);

  const detailTask = useMemo(
    () => (detailTaskId ? tasks.find((t) => t.id === detailTaskId) ?? null : null),
    [detailTaskId, tasks]
  );

  useEffect(() => {
    if (!initialFocusedTaskId) return;
    if (tasks.some((t) => t.id === initialFocusedTaskId)) {
      setDetailTaskId(initialFocusedTaskId);
      onClearFocusedTask?.();
    }
  }, [initialFocusedTaskId, tasks, onClearFocusedTask]);

  useEffect(() => {
    if (!taskPrefill) return;
    setEditingTask(null);
    setTitle(taskPrefill.title ?? '');
    setDescription('');
    setCommitteeId(
      scopedCommitteeId ?? taskPrefill.committeeId ?? committees[0]?.id ?? 'technical'
    );
    setAssigneeId(userUid ?? '');
    setCoAssigneeUids([]);
    setGrantedCapability('none');
    setDueDate('');
    setPriority('high');
    setTaskStatus('pending');
    setMilestones([]);
    setTaskForceId('');
    setLinkedEventId(taskPrefill.linkedEventId ?? '');
    setLinkedInitiativeId(taskPrefill.linkedInitiativeId ?? '');
    setFormError(null);
    setShowTaskModal(true);
    onClearTaskPrefill?.();
  }, [taskPrefill, scopedCommitteeId, committees, userUid, onClearTaskPrefill]);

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
      const resolvedCommitteeId =
        roleCommitteeId ||
        committees.find((c) => c.name === committeeInterest)?.id ||
        undefined;
      const matchesCommittee = Boolean(
        (selectedCommitteeName && committeeInterest === selectedCommitteeName) ||
          (resolvedCommitteeId && resolvedCommitteeId === (scopedCommitteeId ?? committeeId))
      );
      list.push({
        uid,
        name,
        label: `${name}${committeeInterest ? ` (${committeeInterest})` : ''} — ${getRoleLabel(role)}`,
        committeeId: resolvedCommitteeId,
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
    return list.map(({ uid, name, label, committeeId: cId }) => ({
      uid,
      name,
      label,
      committeeId: cId,
    }));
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

  const cancelledCount = useMemo(
    () => tasks.filter((t) => t.status === 'cancelled').length,
    [tasks]
  );

  const openTasksCount = useMemo(
    () => tasks.filter((t) => isTaskActiveStatus(t.status)).length,
    [tasks]
  );
  const myOpenTasksCount = useMemo(
    () =>
      userUid
        ? tasks.filter(
            (t) => isTaskParticipant(t, userUid) && isTaskActiveStatus(t.status)
          ).length
        : 0,
    [tasks, userUid]
  );

  const actionQueue = useMemo(
    () =>
      buildActionRequiredQueue({
        tasks,
        uid: userUid,
        role: userRole,
        committeeId: userCommitteeId,
      }),
    [tasks, userUid, userRole, userCommitteeId]
  );

  const filteredTasks = tasks.filter((t) => {
    const matchScope =
      scopeFilter === 'all'
        ? true
        : scopeFilter === 'mine'
          ? isTaskParticipant(t, userUid)
          : Boolean(userCommitteeId && t.committeeId === userCommitteeId);
    const matchComm = committeeFilter === 'all' || t.committeeId === committeeFilter;
    const matchPrio = priorityFilter === 'all' || t.priority === priorityFilter;
    const matchStatus =
      statusFilter === 'all' ? t.status !== 'cancelled' : t.status === statusFilter;
    return matchScope && matchComm && matchPrio && matchStatus;
  });

  const openCreateModal = () => {
    setEditingTask(null);
    setTitle('');
    setDescription('');
    setCommitteeId(scopedCommitteeId ?? committees[0]?.id ?? 'technical');
    setAssigneeId(assignableMembers[0]?.uid ?? userUid ?? '');
    setCoAssigneeUids([]);
    setGrantedCapability('none');
    setDueDate('');
    setPriority('high');
    setTaskStatus('pending');
    setMilestones([]);
    setTaskForceId('');
    setLinkedEventId('');
    setLinkedInitiativeId('');
    setFormError(null);
    setShowTaskModal(true);
  };

  const openEditModal = (task: CouncilTask) => {
    setEditingTask(task);
    setTitle(task.title);
    setDescription(task.description ?? '');
    setCommitteeId(task.committeeId);
    setAssigneeId(task.assigneeUid);
    setCoAssigneeUids(task.coAssigneeUids ?? []);
    setGrantedCapability(task.grantedCapability ?? 'none');
    setDueDate(normalizeDateInputValue(task.dueDate));
    setPriority(task.priority);
    setTaskStatus(task.status);
    setMilestones(task.milestones ?? []);
    setTaskForceId(task.taskForceId ?? '');
    setLinkedEventId(task.linkedEventId ?? '');
    setLinkedInitiativeId(task.linkedInitiativeId ?? '');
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

    const matchedTf = taskForces.find((tf) => tf.id === taskForceId);
    const matchedEv = events.find((ev) => ev.id === linkedEventId);
    const matchedInit = initiatives.find((ini) => ini.id === linkedInitiativeId);
    const finalAssigneeUid = matchedMember?.uid ?? (editingTask ? editingTask.assigneeUid : userUid);
    const cleanCoUids = coAssigneeUids.filter((id) => id && id !== finalAssigneeUid);
    const cleanCoNames = cleanCoUids.map((id) => {
      const fromMembers = assignableMembers.find((m) => m.uid === id)?.name;
      if (fromMembers) return fromMembers;
      const prevIdx = editingTask?.coAssigneeUids?.indexOf(id) ?? -1;
      if (prevIdx >= 0 && editingTask?.coAssigneeNames?.[prevIdx]) {
        return editingTask.coAssigneeNames[prevIdx];
      }
      return 'عضو مساند';
    });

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
          coAssigneeUids: cleanCoUids,
          coAssigneeNames: cleanCoNames,
          grantedCapability,
          dueDate: dueDate.trim(),
          priority,
          termLabel: activeTermLabel,
          milestones,
          taskForceId: matchedTf?.id ?? '',
          taskForceName: matchedTf?.title ?? '',
          linkedEventId: matchedEv?.id ?? '',
          linkedEventTitle: matchedEv?.title ?? '',
          linkedInitiativeId: matchedInit?.id ?? '',
          linkedInitiativeTitle: matchedInit?.title ?? '',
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
          coAssigneeUids: cleanCoUids,
          coAssigneeNames: cleanCoNames,
          grantedCapability,
          dueDate: dueDate.trim(),
          priority,
          termLabel: activeTermLabel,
          milestones,
          taskForceId: matchedTf?.id,
          taskForceName: matchedTf?.title,
          linkedEventId: matchedEv?.id,
          linkedEventTitle: matchedEv?.title,
          linkedInitiativeId: matchedInit?.id,
          linkedInitiativeTitle: matchedInit?.title,
          createdByUid: userUid,
          creatorName: userName?.trim() || 'قيادة اللجنة',
        });
      }
      setShowTaskModal(false);
      setEditingTask(null);
      setTitle('');
      setDescription('');
      setCoAssigneeUids([]);
      setGrantedCapability('none');
      setDueDate('');
      setMilestones([]);
      toast.success(editingTask ? 'تم تحديث بيانات المهمة.' : 'تم إسناد المهمة وإشعار الفريق بنجاح.');
    } catch (err) {
      setFormError(formatFirestoreUiError(err, 'تعذر حفظ بيانات المهمة.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleAcceptTask = async (task: CouncilTask) => {
    if (!userUid) {
      onRequireAuth();
      return;
    }
    setLifecycleBusy(true);
    try {
      await acceptCouncilTask({
        task,
        actorUid: userUid,
        actorName: userName?.trim() || task.assigneeName,
      });
      if (detailTaskId === task.id) {
        setDeliverableStatus('in_progress');
      }
      toast.success('تم استلام المهمة', `بدأت العمل على «${task.title}».`);
    } catch (err) {
      toast.error(formatFirestoreUiError(err, 'تعذر تأكيد استلام المهمة.'));
    } finally {
      setLifecycleBusy(false);
    }
  };

  const handleSubmitForReview = async (task: CouncilTask, url: string, note: string) => {
    if (!userUid) {
      onRequireAuth();
      return;
    }
    setDeliverableError(null);
    setDeliverableSuccess(null);
    const err = validateDeliverableInput({ deliverableUrl: url, deliverableNote: note });
    if (err) {
      setDeliverableError(err);
      return;
    }

    setLifecycleBusy(true);
    try {
      await submitCouncilTaskForReview({
        task,
        actorUid: userUid,
        actorName: userName?.trim() || task.assigneeName,
        deliverableUrl: url,
        deliverableNote: note,
      });
      if (detailTaskId === task.id) {
        setDeliverableStatus('submitted_review');
        setDeliverableSuccess('تم تسليم المخرجات وإشعار القيادة للمراجعة والاعتماد.');
      }
      toast.success('تم إرسال المهمة للمراجعة والاعتماد.');
    } catch (submitErr) {
      const msg = formatFirestoreUiError(submitErr, 'تعذر تسليم المهمة للمراجعة.');
      setDeliverableError(msg);
      toast.error(msg);
    } finally {
      setLifecycleBusy(false);
    }
  };

  const handleApproveTask = async (task: CouncilTask) => {
    if (!userUid) {
      onRequireAuth();
      return;
    }
    setLifecycleBusy(true);
    try {
      await approveCompletedTask({
        task,
        leaderUid: userUid,
        leaderName: userName?.trim() || 'قيادة اللجنة',
        ...(detailTaskId === task.id
          ? { deliverableUrl, deliverableNote }
          : {}),
      });
      if (detailTaskId === task.id) {
        setDeliverableStatus('completed');
        setDeliverableSuccess('تم اعتماد الإنجاز النهائي وتوثيقه في سجل الأعضاء.');
      }
      toast.success('تم اعتماد إنجاز المهمة النهائي.', 'أُدرجت في سجل الإنجاز الموثق للفريق.');
    } catch (err) {
      toast.error(formatFirestoreUiError(err, 'تعذر اعتماد المهمة.'));
    } finally {
      setLifecycleBusy(false);
    }
  };

  const handleDeliverableSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!detailTask) return;
    if (deliverableStatus === 'submitted_review') {
      await handleSubmitForReview(detailTask, deliverableUrl, deliverableNote);
      return;
    }
    if (deliverableStatus === 'completed' && canManageSpecificTask(detailTask)) {
      await handleApproveTask(detailTask);
      return;
    }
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
        submittedByUid: userUid ?? undefined,
      });
      setDeliverableSuccess('تم حفظ مخرجات المهمة وتحديث حالة التنفيذ بنجاح.');
    } catch (submitErr) {
      setDeliverableError(
        formatFirestoreUiError(submitErr, 'تعذر حفظ مخرجات المهمة.')
      );
    } finally {
      setDeliverableBusy(false);
    }
  };

  const handleToggleMilestone = async (milestoneId: string) => {
    if (!detailTask || !userUid) return;
    const updated = (detailTask.milestones ?? []).map((ms) =>
      ms.id === milestoneId
        ? {
            ...ms,
            completed: !ms.completed,
            ...(ms.completed
              ? { completedAt: undefined, completedByUid: undefined }
              : { completedAt: new Date().toISOString(), completedByUid: userUid }),
          }
        : ms
    );
    setMilestoneBusy(true);
    try {
      await updateTaskMilestones(detailTask.id, updated);
    } catch (err) {
      toast.error(formatFirestoreUiError(err, 'تعذر تحديث نقطة الإنجاز.'));
    } finally {
      setMilestoneBusy(false);
    }
  };

  const handleAddMilestone = async (pointTitle: string) => {
    if (!detailTask) return;
    const existing = detailTask.milestones ?? [];
    const updated: TaskMilestone[] = [
      ...existing,
      {
        id: `ms_${Date.now()}_${existing.length + 1}`,
        title: pointTitle.trim(),
        completed: false,
      },
    ];
    setMilestoneBusy(true);
    try {
      await updateTaskMilestones(detailTask.id, updated);
    } catch (err) {
      toast.error(formatFirestoreUiError(err, 'تعذر إضافة نقطة الإنجاز.'));
    } finally {
      setMilestoneBusy(false);
    }
  };

  const handleReopenTask = async (reason: string) => {
    if (!detailTask || !userUid) return;
    setReopenBusy(true);
    try {
      await reopenCouncilTaskWithReason({
        taskId: detailTask.id,
        reopenReason: reason,
        reopenedByUid: userUid,
        reopenedByName: userName?.trim() || 'قيادة اللجنة',
        nextStatus: 'in_progress',
        task: detailTask,
      });
      toast.success('تمت إعادة فتح المهمة وتوثيق السبب في سجل الرقابة.');
    } catch (err) {
      const msg = formatFirestoreUiError(err, 'تعذر إعادة فتح المهمة.');
      toast.error(msg);
      throw new Error(msg);
    } finally {
      setReopenBusy(false);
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

  const handleCancelTask = async (task: CouncilTask) => {
    setActionError(null);
    if (!userUid) {
      onRequireAuth();
      return;
    }
    const confirmed = await confirm({
      title: 'تأكيد أرشفة وإلغاء المهمة',
      message: `هل تريد نقل مهمة «${task.title}» إلى الأرشيف (ملغاة) بدلاً من حذف سجلها نهائياً؟`,
      confirmLabel: 'أرشفة المهمة',
      tone: 'danger',
    });
    if (!confirmed) return;
    try {
      await cancelCouncilTask(task.id, task);
      toast.success(`تمت أرشفة مهمة «${task.title}».`);
    } catch (err) {
      setActionError(formatFirestoreUiError(err, 'تعذر أرشفة المهمة.'));
    }
  };

  const handleDeleteTask = async (task: CouncilTask) => {
    setActionError(null);
    if (!userUid) {
      onRequireAuth();
      return;
    }
    if (!canHardDeleteTask(task.status, userRole)) {
      toast.error('لا يمكن حذف المهام الجارية أو المكتملة نهائياً؛ استخدم خيار الأرشفة.');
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
      if (detailTaskId === task.id) setDetailTaskId(null);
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
        coAssigneeUids: task.coAssigneeUids,
        currentStatus: task.status,
      })
    ) {
      return;
    }
    const allowed = getAllowedNextTaskStatuses(task.status, userRole);
    if (!allowed.includes(nextStatus)) {
      toast.error('لا يمكن التراجع الحر عن المهمة المكتملة؛ افتح التفاصيل لتوثيق سبب إعادة الفتح.');
      return;
    }
    try {
      await updateCouncilTaskStatus(task.id, nextStatus, task);
      toast.success(`تم تحديث حالة «${task.title}» إلى «${getTaskStatusLabel(nextStatus)}».`);
    } catch (err) {
      const msg = formatFirestoreUiError(err, 'تعذر تحديث حالة المهمة.');
      setActionError(msg);
      toast.error(msg);
    }
  };

  const boardColumns =
    statusFilter === 'cancelled'
      ? [
          {
            status: 'cancelled' as TaskStatus,
            title: 'مهام ملغاة / مؤرشفة',
            subtitle: 'المهام المؤرشفة للرجوع الإداري دون احتسابها ضمن المهام المتأخرة',
          },
        ]
      : STATUS_COLUMNS;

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
                onClick={() => handleChangeViewMode('board')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[13px] font-semibold whitespace-nowrap transition-all ${
                  viewMode === 'board'
                    ? 'itsu-btn-growth-gradient'
                    : 'text-[#334155] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] hover:bg-white/60 dark:hover:bg-[#13253E]'
                }`}
              >
                <Columns3 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>لوحة مراحل</span>
              </button>
              <button
                type="button"
                onClick={() => handleChangeViewMode('table')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[13px] font-semibold whitespace-nowrap transition-all ${
                  viewMode === 'table'
                    ? 'itsu-btn-growth-gradient'
                    : 'text-[#334155] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] hover:bg-white/60 dark:hover:bg-[#13253E]'
                }`}
              >
                <Table2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>قائمة مرتبة</span>
              </button>
              <button
                type="button"
                onClick={() => handleChangeViewMode('timeline')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[13px] font-semibold whitespace-nowrap transition-all ${
                  viewMode === 'timeline'
                    ? 'itsu-btn-growth-gradient'
                    : 'text-[#334155] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] hover:bg-white/60 dark:hover:bg-[#13253E]'
                }`}
              >
                <CalendarClock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>جدول زمني</span>
              </button>
            </div>

            <ContextHelpButton
              title="المهام والتنفيذ"
              summary="يتيح هذا القسم تنظيم مهام المجلس واللجان وربطها مباشرة بالفعاليات والمبادرات مع متابعة الموعد النهائي والاعتماد."
              steps={[
                'بدّل بين العرض الثلاثي: لوحة مراحل، قائمة مرتبة، أو جدول زمني حسب الموعد.',
                'استخدم الفلاتر لتصفية المهام حسب اللجنة أو الحالة أو الأولوية.',
                'اضغط على أي مهمة لرفع المخرجات أو ربطها بالفعالية أو إرسالها للاعتماد.',
              ]}
            />

            {canManageTasks && (
              <button
                type="button"
                onClick={openCreateModal}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-lg itsu-btn-growth-gradient text-[13px] font-bold whitespace-nowrap"
              >
                <Plus className="w-4 h-4 text-white" aria-hidden="true" />
                <span>إسناد مهمة جديدة</span>
              </button>
            )}
          </div>
        }
      />

      {onNavigate && (
        <ContextualWorkflowBar
          stageLabel="متابعة التنفيذ"
          summary="اربط مهام لجنتك مباشرة بصفحة الفعالية أو اطلب تصميماً وتغطية من الإعلام أو اعرض المخرجات في حصاد الفصل."
          steps={[
            {
              id: 'to-events',
              label: 'الفعاليات المرتبطة',
              onClick: () => onNavigate('events'),
            },
            {
              id: 'to-initiatives',
              label: 'المبادرات والدورات',
              onClick: () => onNavigate('initiatives'),
            },
            {
              id: 'to-showcase',
              label: 'حصاد الفصل والأرشيف',
              onClick: () => onNavigate('showcase'),
              primary: true,
            },
          ]}
        />
      )}

      {hasCouncilAccess && (
        <div className="space-y-3">
          <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2 text-[#475569] dark:text-[#CBD5E1]">
              <span className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">ملخص الأولويات:</span>
              <span className="font-mono-tabular">{openTasksCount} مهمة نشطة</span>
              {userUid && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-[#0369A1] dark:text-[#38BDF8]">
                    {myOpenTasksCount} موكلة لك
                  </span>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={() => setShowCoordinatorDesk((prev) => !prev)}
              className="inline-flex items-center gap-1 font-bold text-[#0369A1] dark:text-[#38BDF8] hover:underline"
            >
              <span>{showCoordinatorDesk ? 'إخفاء مكتب المنسق' : 'عرض مكتب المنسق التفصيلي'}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${showCoordinatorDesk ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </button>
          </div>

          {showCoordinatorDesk && (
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
        </div>
      )}

      {!hasCouncilAccess && (
        <div className="p-4 rounded-xl itsu-panel-tinted border flex items-center justify-between gap-4 text-[13px] text-[#334155] dark:text-[#CBD5E1]">
          <div className="flex items-center gap-2.5">
            <Lock className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8] shrink-0" aria-hidden="true" />
            <span>
              أنت تستعرض حالياً لوحة متابعة المهام. يمكنك التفاعل المباشر مع المهام الموكلة إليك أو المساند فيها.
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

      {userUid && actionQueue.totalCount > 0 && (
        <section
          aria-label="مطلوب منك الآن"
          className="bg-white dark:bg-[#0E1C2F] border border-[#0284C7]/45 dark:border-[#38BDF8]/40 rounded-xl p-4 sm:p-5 space-y-3 shadow-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E2E8F0] dark:border-[#203959]">
            <div className="flex items-center gap-2 text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              <AlertCircle className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
              <span>مطلوب منك الآن ({actionQueue.totalCount})</span>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-semibold">
              {actionQueue.unaccepted.length > 0 && (
                <span className="text-[#047857] dark:text-[#34D399]">
                  بانتظار استلامك: <span className="font-mono-tabular">{actionQueue.unaccepted.length}</span>
                </span>
              )}
              {actionQueue.awaitingReview.length > 0 && (
                <span className="text-[#7C3AED] dark:text-[#C4B5FD]">
                  بانتظار اعتمادك: <span className="font-mono-tabular">{actionQueue.awaitingReview.length}</span>
                </span>
              )}
              {actionQueue.urgentOrOverdue.length > 0 && (
                <span className="text-[#B91C1C] dark:text-[#FCA5A5]">
                  عاجلة / متأخرة: <span className="font-mono-tabular">{actionQueue.urgentOrOverdue.length}</span>
                </span>
              )}
            </div>
          </div>

          <div className="divide-y divide-[#E2E8F0] dark:divide-[#203959]">
            {actionQueue.unaccepted.slice(0, 4).map((task) => (
              <div
                key={`accept-${task.id}`}
                className="py-2.5 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-2.5 text-xs"
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-[#047857] dark:text-[#34D399]">
                    تكليف جديد بانتظار الاستلام · {task.committeeName}
                  </div>
                  <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                    {task.title}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={lifecycleBusy}
                    onClick={() => void handleAcceptTask(task)}
                    className="min-h-[34px] inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[#047857] text-white text-[11px] font-semibold hover:bg-[#065F46] disabled:opacity-50 whitespace-nowrap"
                  >
                    <Play className="w-3 h-3" aria-hidden="true" />
                    <span>استلمت المهمة — بدء</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDetailTaskId(task.id)}
                    className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[#E2E8F0] dark:border-[#203959] text-[11px] font-semibold text-[#0F172A] dark:text-[#F1F5F9] whitespace-nowrap"
                  >
                    التفاصيل
                  </button>
                </div>
              </div>
            ))}

            {actionQueue.awaitingReview.slice(0, 4).map((task) => (
              <div
                key={`review-${task.id}`}
                className="py-2.5 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-2.5 text-xs"
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-[#7C3AED] dark:text-[#C4B5FD]">
                    مخرجات جاهزة للمراجعة · {task.assigneeName}
                  </div>
                  <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                    {task.title}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={lifecycleBusy}
                    onClick={() => void handleApproveTask(task)}
                    className="min-h-[34px] inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[#047857] text-white text-[11px] font-semibold hover:bg-[#065F46] disabled:opacity-50 whitespace-nowrap"
                  >
                    <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                    <span>اعتماد الإنجاز</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDetailTaskId(task.id)}
                    className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[#E2E8F0] dark:border-[#203959] text-[11px] font-semibold text-[#0369A1] dark:text-[#38BDF8] whitespace-nowrap"
                  >
                    مراجعة المخرجات
                  </button>
                </div>
              </div>
            ))}

            {actionQueue.urgentOrOverdue.slice(0, 3).map((task) => (
              <div
                key={`urgent-${task.id}`}
                className="py-2.5 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-2.5 text-xs"
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-[#B91C1C] dark:text-[#FCA5A5]">
                    {isTaskOverdue(task.dueDate, task.status)
                      ? `متأخرة (${task.dueDate})`
                      : `أولوية عالية (${task.dueDate})`}{' '}
                    · {task.assigneeName}
                  </div>
                  <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                    {task.title}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDetailTaskId(task.id)}
                  className="min-h-[34px] px-3 py-1 rounded-lg border border-[#E2E8F0] dark:border-[#203959] text-[11px] font-semibold text-[#0F172A] dark:text-[#F1F5F9] whitespace-nowrap shrink-0"
                >
                  فتح المهمة
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {userUid && (
            <div className="inline-flex items-center p-0.5 rounded-lg bg-[#F1F5F9] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959]">
              <button
                type="button"
                onClick={() => setScopeFilter('all')}
                className={`px-2.5 py-1.5 rounded-md text-xs font-bold transition-colors ${
                  scopeFilter === 'all'
                    ? 'bg-white dark:bg-[#0E1C2F] text-[#0F172A] dark:text-[#F1F5F9] shadow-xs'
                    : 'text-[#475569] dark:text-[#94A3B8]'
                }`}
              >
                الكل
              </button>
              <button
                type="button"
                onClick={() => setScopeFilter('mine')}
                className={`px-2.5 py-1.5 rounded-md text-xs font-bold transition-colors ${
                  scopeFilter === 'mine'
                    ? 'bg-[#0284C7] text-white shadow-xs'
                    : 'text-[#475569] dark:text-[#94A3B8]'
                }`}
              >
                مهامي ({myOpenTasksCount})
              </button>
              {userCommitteeId && (
                <button
                  type="button"
                  onClick={() => setScopeFilter('my_committee')}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-bold transition-colors ${
                    scopeFilter === 'my_committee'
                      ? 'bg-[#047857] text-white shadow-xs'
                      : 'text-[#475569] dark:text-[#94A3B8]'
                  }`}
                >
                  لجنتي
                </button>
              )}
            </div>
          )}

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
            className="min-h-[38px] rounded-lg border border-[#C8DFEF] dark:border-[#334155] bg-white/95 dark:bg-[#0B1120] px-3 py-2 text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9]"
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
            className="min-h-[38px] rounded-lg border border-[#C8DFEF] dark:border-[#334155] bg-white/95 dark:bg-[#0B1120] px-3 py-2 text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9]"
          >
            <option value="all">المهام النشطة والمكتملة</option>
            <option value="pending">قيد الإعداد</option>
            <option value="in_progress">قيد التنفيذ</option>
            <option value="submitted_review">بانتظار الاعتماد</option>
            <option value="completed">مكتملة ومعتمدة</option>
            <option value="cancelled">ملغاة / مؤرشفة ({cancelledCount})</option>
          </select>
        </div>
      </div>

      {viewMode === 'board' ? (
        <div
          className={`itsu-surface-card border rounded-xl overflow-hidden grid grid-cols-1 ${
            boardColumns.length === 1 ? '' : 'md:grid-cols-2 xl:grid-cols-4'
          } divide-y xl:divide-y-0 xl:divide-x xl:divide-x-reverse divide-[#D4E3EF] dark:divide-[#203959]`}
        >
          {boardColumns.map((col) => {
            const colTasks = filteredTasks.filter((t) => t.status === col.status);
            return (
              <section key={col.status} className="p-5 flex flex-col gap-4">
                <div className="flex items-start justify-between border-b border-[#E2E8F0] dark:border-[#203959] pb-3.5">
                  <div>
                    <h2 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                      {col.title}
                    </h2>
                    <p className="text-[11px] text-[#475569] dark:text-[#94A3B8] mt-0.5">
                      {col.subtitle}
                    </p>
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
                          coAssigneeUids: task.coAssigneeUids,
                          currentStatus: task.status,
                        });
                      return (
                        <TaskCardItem
                          key={task.id}
                          task={task}
                          userRole={userRole}
                          editable={editable}
                          canManage={canManageSpecificTask(task)}
                          hasCouncilAccess={hasCouncilAccess}
                          canQuickAccept={Boolean(
                            userUid &&
                              task.status === 'pending' &&
                              isTaskParticipant(task, userUid)
                          )}
                          acceptBusy={lifecycleBusy}
                          onQuickAccept={(item) => void handleAcceptTask(item)}
                          onOpenDetail={(item) => setDetailTaskId(item.id)}
                          onStatusChange={(item, st) => void handleStatusChange(item, st)}
                          onEdit={openEditModal}
                          onCancelTask={(item) => void handleCancelTask(item)}
                          onDelete={(item) => void handleDeleteTask(item)}
                          onOpenActivity={
                            onNavigate
                              ? (kind) => onNavigate(kind === 'event' ? 'events' : 'initiatives')
                              : undefined
                          }
                        />
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      ) : viewMode === 'timeline' ? (
        <div className="space-y-4">
          {groupTasksByTimeline(filteredTasks).length === 0 ? (
            <div className="itsu-glass-card border rounded-xl p-10 text-center text-xs itsu-neutral-text">
              لا توجد مهام مطابقة لعرض الجدول الزمني حالياً.
            </div>
          ) : (
            groupTasksByTimeline(filteredTasks).map((bucket) => (
              <section
                key={bucket.id}
                className="itsu-glass-card border rounded-2xl overflow-hidden"
              >
                <div
                  className={`px-5 py-3 border-b itsu-border-theme flex items-center justify-between gap-2 ${
                    bucket.id === 'overdue'
                      ? 'bg-[#FEF2F2]/80 dark:bg-[#3A161D]/50'
                      : bucket.id === 'today'
                        ? 'bg-[#EFF6FF]/90 dark:bg-[#0D2842]/70'
                        : 'bg-[#F8FAFC]/80 dark:bg-[#0B1726]/60'
                  }`}
                >
                  <div>
                    <h2
                      className={`font-display text-sm font-extrabold ${
                        bucket.id === 'overdue'
                          ? 'text-[#B91C1C] dark:text-[#FCA5A5]'
                          : 'itsu-primary-text'
                      }`}
                    >
                      {bucket.label}
                    </h2>
                    <p className="text-[11px] itsu-neutral-text">{bucket.hint}</p>
                  </div>
                  <span className="font-mono-tabular px-2.5 py-0.5 rounded-md bg-white/85 dark:bg-[#0E1C2F] border itsu-border-theme text-xs font-bold itsu-primary-text">
                    {bucket.tasks.length}
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 divide-y md:divide-y-0 gap-0 p-2 sm:p-3 md:gap-3">
                  {bucket.tasks.map((task) => {
                    const editable =
                      userUid !== null &&
                      canUpdateTaskStatus({
                        role: userRole,
                        userUid,
                        assigneeUid: task.assigneeUid,
                        coAssigneeUids: task.coAssigneeUids,
                        currentStatus: task.status,
                      });
                    return (
                      <div
                        key={task.id}
                        className="rounded-xl border itsu-border-theme bg-white/85 dark:bg-[#0B1726]/75 px-3"
                      >
                        <TaskCardItem
                          task={task}
                          userRole={userRole}
                          editable={editable}
                          canManage={canManageSpecificTask(task)}
                          hasCouncilAccess={hasCouncilAccess}
                          canQuickAccept={Boolean(
                            userUid &&
                              task.status === 'pending' &&
                              isTaskParticipant(task, userUid)
                          )}
                          acceptBusy={lifecycleBusy}
                          onQuickAccept={(item) => void handleAcceptTask(item)}
                          onOpenDetail={(item) => setDetailTaskId(item.id)}
                          onStatusChange={(item, st) => void handleStatusChange(item, st)}
                          onEdit={openEditModal}
                          onCancelTask={(item) => void handleCancelTask(item)}
                          onDelete={(item) => void handleDeleteTask(item)}
                          onOpenActivity={
                            onNavigate
                              ? (kind) => onNavigate(kind === 'event' ? 'events' : 'initiatives')
                              : undefined
                          }
                        />
                      </div>
                    );
                  })}
                </div>
              </section>
            ))
          )}
        </div>
      ) : (
        <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl overflow-x-auto">
          <table className="w-full text-right text-sm border-collapse">
            <thead>
              <tr className="border-b border-[#E2E8F0] dark:border-[#203959] text-xs font-semibold text-[#475569] dark:text-[#CBD5E1]">
                <th className="py-3.5 px-5">عنوان المهمة</th>
                <th className="py-3.5 px-4">اللجنة المسؤولة</th>
                <th className="py-3.5 px-4">العضو المكلف</th>
                <th className="py-3.5 px-4">بنود الإنجاز</th>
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
                    coAssigneeUids: task.coAssigneeUids,
                    currentStatus: task.status,
                  });
                const ms = calcTaskMilestoneProgress(task.milestones);
                const allowedStatuses = getAllowedNextTaskStatuses(task.status, userRole);
                const canDeleteHard =
                  canManageSpecificTask(task) && canHardDeleteTask(task.status, userRole);
                const canArchive =
                  canManageSpecificTask(task) && canCancelTask(task.status, userRole);

                return (
                  <tr key={task.id} className="hover:bg-[#F8FAFC] dark:hover:bg-[#13253E]">
                    <td className="py-3.5 px-5 font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                      <button
                        type="button"
                        onClick={() => setDetailTaskId(task.id)}
                        className="text-right hover:text-[#0369A1] dark:hover:text-[#38BDF8] transition-colors"
                      >
                        {task.title}
                      </button>
                      <div className="text-[11px] font-normal text-[#475569] dark:text-[#94A3B8]">
                        {TASK_PRIORITY_LABELS[task.priority]}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <CommitteeMarker
                        committeeId={task.committeeId}
                        committeeName={task.committeeName}
                        compact
                      />
                    </td>
                    <td className="py-3.5 px-4 text-[#0F172A] dark:text-[#F1F5F9]">
                      {task.assigneeName}
                    </td>
                    <td className="py-3.5 px-4 font-mono-tabular text-xs text-[#475569] dark:text-[#CBD5E1]">
                      {ms.total > 0 ? `${ms.done}/${ms.total} (${ms.percent}%)` : '—'}
                    </td>
                    <td className="py-3.5 px-4 font-mono-tabular text-xs text-[#475569] dark:text-[#CBD5E1]">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={
                            isTaskOverdue(task.dueDate, task.status)
                              ? 'text-[#B91C1C] dark:text-[#FCA5A5] font-semibold'
                              : ''
                          }
                        >
                          {task.dueDate}
                        </span>
                        {isTaskOverdue(task.dueDate, task.status) && (
                          <span className="text-[11px] font-bold text-[#B91C1C] dark:text-[#FCA5A5]">
                            (متأخرة)
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs font-semibold">
                      {editable && allowedStatuses.length > 1 ? (
                        <select
                          aria-label={`تغيير حالة مهمة ${task.title}`}
                          value={task.status}
                          onChange={(e) =>
                            void handleStatusChange(task, e.target.value as TaskStatus)
                          }
                          className="rounded-lg border border-[#CBD5E1] dark:border-[#334155] px-2 py-1 text-xs bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9]"
                        >
                          {allowedStatuses.map((st) => (
                            <option key={st} value={st}>
                              {getTaskStatusLabel(st)}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span
                          className={
                            task.status === 'completed'
                              ? 'text-[#047857] dark:text-[#34D399]'
                              : task.status === 'in_progress'
                                ? 'text-[#0369A1] dark:text-[#38BDF8]'
                                : task.status === 'cancelled'
                                  ? 'text-[#64748B] dark:text-[#94A3B8]'
                                  : 'text-[#B45309] dark:text-[#FBBF24]'
                          }
                        >
                          {getTaskStatusLabel(task.status)}
                        </span>
                      )}
                    </td>
                    {canManageTasks && (
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDetailTaskId(task.id)}
                            className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg border border-[#E2E8F0] dark:border-[#203959] text-[#0369A1] dark:text-[#38BDF8] hover:bg-[#F0F9FF] dark:hover:bg-[#0C263B]"
                            aria-label={`تفاصيل وتعليقات ${task.title}`}
                          >
                            <MessageSquare className="w-4 h-4" aria-hidden="true" />
                          </button>
                          {canManageSpecificTask(task) && (
                            <>
                              <button
                                type="button"
                                onClick={() => openEditModal(task)}
                                className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg border border-[#E2E8F0] dark:border-[#203959] text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F8FAFC] dark:hover:bg-[#13253E]"
                                aria-label={`تعديل ${task.title}`}
                              >
                                <Edit3 className="w-4 h-4" aria-hidden="true" />
                              </button>
                              {canArchive && (
                                <button
                                  type="button"
                                  onClick={() => void handleCancelTask(task)}
                                  className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg border border-[#E2E8F0] dark:border-[#203959] text-[#B45309] dark:text-[#FBBF24] hover:bg-[#FFFBEB] dark:hover:bg-[#2F2107]"
                                  aria-label={`أرشفة ${task.title}`}
                                >
                                  <Archive className="w-4 h-4" aria-hidden="true" />
                                </button>
                              )}
                              {canDeleteHard && (
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteTask(task)}
                                  className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg border border-[#E2E8F0] dark:border-[#203959] text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#3A161D]"
                                  aria-label={`حذف ${task.title}`}
                                >
                                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                                </button>
                              )}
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

      {hasMoreTasks && onLoadMoreTasks && (
        <div className="flex justify-center pt-2">
          <button
            type="button"
            onClick={onLoadMoreTasks}
            className="min-h-[42px] px-5 py-2 rounded-lg itsu-btn-surface-tint text-xs font-bold border"
          >
            عرض المزيد من المهام
          </button>
        </div>
      )}

      <TaskEditorModal
        open={showTaskModal}
        editingTask={editingTask}
        committees={committees}
        taskForces={taskForces}
        events={events}
        initiatives={initiatives}
        scopedCommitteeId={scopedCommitteeId}
        userRole={userRole}
        assignableMembers={assignableMembers}
        formError={formError}
        submitting={submitting}
        title={title}
        description={description}
        committeeId={committeeId}
        assigneeId={assigneeId}
        coAssigneeUids={coAssigneeUids}
        grantedCapability={grantedCapability}
        dueDate={dueDate}
        priority={priority}
        taskStatus={taskStatus}
        milestones={milestones}
        taskForceId={taskForceId}
        linkedEventId={linkedEventId}
        linkedInitiativeId={linkedInitiativeId}
        onChangeTitle={setTitle}
        onChangeDescription={setDescription}
        onChangeCommitteeId={setCommitteeId}
        onChangeAssigneeId={(nextUid) => {
          setAssigneeId(nextUid);
          setCoAssigneeUids((prev) => prev.filter((id) => id !== nextUid));
          if (!scopedCommitteeId && !editingTask) {
            const matched = assignableMembers.find((m) => m.uid === nextUid);
            if (matched?.committeeId && committees.some((c) => c.id === matched.committeeId)) {
              setCommitteeId(matched.committeeId);
            }
          }
        }}
        onChangeCoAssigneeUids={setCoAssigneeUids}
        onChangeGrantedCapability={setGrantedCapability}
        onChangeDueDate={setDueDate}
        onChangePriority={setPriority}
        onChangeTaskStatus={setTaskStatus}
        onChangeMilestones={setMilestones}
        onChangeTaskForceId={setTaskForceId}
        onChangeLinkedEventId={setLinkedEventId}
        onChangeLinkedInitiativeId={setLinkedInitiativeId}
        onClose={() => setShowTaskModal(false)}
        onSubmit={handleSaveTask}
      />

      <TaskDetailModal
        detailTask={detailTask}
        userUid={userUid}
        userRole={userRole}
        hasCouncilAccess={hasCouncilAccess}
        canManageThisTask={detailTask ? canManageSpecificTask(detailTask) : false}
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
        milestoneBusy={milestoneBusy}
        reopenBusy={reopenBusy}
        lifecycleBusy={lifecycleBusy}
        onChangeDeliverableUrl={setDeliverableUrl}
        onChangeDeliverableNote={setDeliverableNote}
        onChangeDeliverableStatus={setDeliverableStatus}
        onChangeCommentBody={setCommentBody}
        onToggleMilestone={handleToggleMilestone}
        onAddMilestone={handleAddMilestone}
        onAcceptTask={handleAcceptTask}
        onSubmitForReview={handleSubmitForReview}
        onApproveTask={handleApproveTask}
        onReopenTask={handleReopenTask}
        onSubmitDeliverable={handleDeliverableSubmit}
        onSubmitComment={handleAddComment}
        onNavigateToSection={onNavigate}
        onClose={() => setDetailTaskId(null)}
      />
    </div>
  );
}
