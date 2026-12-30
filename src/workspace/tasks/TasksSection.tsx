/**
 * مساحة فريق الاتحاد · المهام والأنشطة المرتبطة
 * أبرز الصادرات: TasksSection
 */
import {
  CalendarClock,
  CheckSquare,
  ChevronDown,
  Columns3,
  Lock,
  Plus,
  Table2,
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
  diagnoseTaskPermissionIssue,
  reopenCouncilTaskWithReason,
  repairLegacyTaskDocument,
  submitCouncilTaskForReview,
  subscribeTaskComments,
  updateCouncilTask,
  updateCouncilTaskStatus,
  updateTaskDeliverable,
  updateTaskMilestones,
} from '../../core/services/itsuService';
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
} from '../../types/itsu';
import { formatFirestoreUiError, isPermissionDeniedError } from '../../utils/core/errorMessages';
import type { TaskPermissionDiagnosis } from '../../utils/committees/taskRuleDiagnostics';
import { getTaskStatusLabel, isTaskOverdue, normalizeDateInputValue } from '../../utils/management/metrics';
import {
  canAccessTasks,
  canCreateTask,
  canUpdateTaskStatus,
  getEffectiveScopedCommitteeId,
  getRoleLabel,
  validateDeliverableInput,
  validateTaskCommentInput,
  validateTaskInput,
} from '../../utils/rbac/rbac';
import {
  type ActiveTaskCapabilitiesSummary,
  buildActionRequiredQueue,
  canCancelTask,
  canHardDeleteTask,
  computeMemberWorkloadMap,
  getAllowedNextTaskStatuses,
  isTaskActiveStatus,
  isTaskDueWithin48Hours,
  isTaskParticipant,
} from '../../utils/committees/taskWorkflow';
import { useConfirm } from '../../core/ui/ConfirmDialog';
import { ContextHelpButton } from '../../core/ui/ContextHelpButton';
import { ContextualWorkflowBar } from '../../core/ui/ContextualWorkflowBar';
import { CoordinatorDeskPanel } from '../my-committee/CoordinatorDeskPanel';
import { SectionVisualBanner } from '../../core/ui/SectionVisualBanner';
import { TaskActionRequiredPanel } from './TaskActionRequiredPanel';
import {
  readStoredTasksView,
  STATUS_COLUMNS,
  TASKS_VIEW_STORAGE_KEY,
} from './tasksConfig';
import { TaskDetailModal } from './TaskDetailModal';
import { TaskEditorModal, type AssignableTaskMember } from './TaskEditorModal';
import { TasksBoardView, TasksTableView, TasksTimelineView } from './TasksViews';
import { useToast } from '../../core/ui/ToastProvider';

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
  const [dueFilter, setDueFilter] = useState<'all' | 'overdue' | 'due_48h'>('all');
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
  const [formDiagnosis, setFormDiagnosis] = useState<TaskPermissionDiagnosis | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionDiagnosis, setActionDiagnosis] = useState<{
    taskId: string;
    diagnosis: TaskPermissionDiagnosis;
  } | null>(null);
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
  const [deliverableDiagnosis, setDeliverableDiagnosis] = useState<TaskPermissionDiagnosis | null>(null);
  const [deliverableSuccess, setDeliverableSuccess] = useState<string | null>(null);
  const [deliverableBusy, setDeliverableBusy] = useState(false);
  const [milestoneBusy, setMilestoneBusy] = useState(false);
  const [reopenBusy, setReopenBusy] = useState(false);
  const [lifecycleBusy, setLifecycleBusy] = useState(false);
  const [repairBusy, setRepairBusy] = useState(false);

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
    setDeliverableDiagnosis(null);
    setDeliverableSuccess(null);
    setCommentError(null);
    const unsub = subscribeTaskComments(detailTask.id, setTaskComments);
    return () => unsub();
  }, [detailTask?.id]);

  const canRepairTasks = userRole === 'super_admin' || userRole === 'executive';

  const runDiagnosisOnPermissionError = (
    err: unknown,
    taskId: string,
    setter: (diagnosis: TaskPermissionDiagnosis | null) => void
  ) => {
    if (!userUid || !isPermissionDeniedError(err)) {
      setter(null);
      return;
    }
    void diagnoseTaskPermissionIssue(taskId, userUid)
      .then((result) => setter(result))
      .catch(() => setter(null));
  };

  const handleRepairTask = async (taskId: string) => {
    if (!userUid || !canRepairTasks) return;
    const confirmed = await confirm({
      title: 'إصلاح وإعادة بناء سجل المهمة',
      message:
        'تم رصد اختلاف في بنية بيانات هذه المهمة يمنع تحديثها. هل تريد تنظيفها وإعادة إنشائها بنفس المعرّف مع الحفاظ على العنوان والبنود والتعليقات؟',
      confirmLabel: 'إصلاح المهمة الآن',
    });
    if (!confirmed) return;

    setRepairBusy(true);
    try {
      await repairLegacyTaskDocument(taskId, userUid);
      setFormError(null);
      setFormDiagnosis(null);
      setDeliverableError(null);
      setDeliverableDiagnosis(null);
      setActionError(null);
      setActionDiagnosis(null);
      toast.success(
        'تم إصلاح سجل المهمة بنجاح.',
        'يمكنك الآن تعديل المهمة أو تسليمها للاعتماد بشكل طبيعي.'
      );
    } catch (repairErr) {
      toast.error(formatFirestoreUiError(repairErr, 'تعذر إصلاح سجل المهمة.'));
    } finally {
      setRepairBusy(false);
    }
  };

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

  const overdueTasksCount = useMemo(
    () => tasks.filter((t) => isTaskOverdue(t.dueDate, t.status)).length,
    [tasks]
  );
  const dueSoonTasksCount = useMemo(
    () =>
      tasks.filter(
        (t) => !isTaskOverdue(t.dueDate, t.status) && isTaskDueWithin48Hours(t.dueDate, t.status)
      ).length,
    [tasks]
  );
  const workloadMap = useMemo(
    () => computeMemberWorkloadMap(tasks, { excludeTaskId: editingTask?.id ?? null }),
    [tasks, editingTask?.id]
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
    const overdue = isTaskOverdue(t.dueDate, t.status);
    const dueSoon = !overdue && isTaskDueWithin48Hours(t.dueDate, t.status);
    const matchDue =
      dueFilter === 'all' ? true : dueFilter === 'overdue' ? overdue : dueSoon;
    return matchScope && matchComm && matchPrio && matchStatus && matchDue;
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
    setFormDiagnosis(null);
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
    setFormDiagnosis(null);
    setShowTaskModal(true);
  };

  const handleSaveTask = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormDiagnosis(null);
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
          creatorName: userName?.trim() || 'إدارة اللجنة',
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
      if (editingTask) {
        runDiagnosisOnPermissionError(err, editingTask.id, setFormDiagnosis);
      }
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
      runDiagnosisOnPermissionError(err, task.id, (d) =>
        setActionDiagnosis(d ? { taskId: task.id, diagnosis: d } : null)
      );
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
    setDeliverableDiagnosis(null);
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
      runDiagnosisOnPermissionError(submitErr, task.id, setDeliverableDiagnosis);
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
    if (!canManageSpecificTask(task)) {
      const deniedMsg = 'اعتماد الإنجاز النهائي متاح لرئاسة اللجنة المالكة للمهمة أو القيادة التنفيذية فقط.';
      if (detailTaskId === task.id) {
        setDeliverableError(deniedMsg);
      }
      toast.error(deniedMsg);
      return;
    }
    if (detailTaskId === task.id) {
      setDeliverableError(null);
      setDeliverableSuccess(null);
    }
    setLifecycleBusy(true);
    try {
      await approveCompletedTask({
        task,
        leaderUid: userUid,
        leaderName: userName?.trim() || 'إدارة اللجنة',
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
      const msg = formatFirestoreUiError(err, 'تعذر اعتماد المهمة.');
      if (detailTaskId === task.id) {
        setDeliverableError(msg);
        runDiagnosisOnPermissionError(err, task.id, setDeliverableDiagnosis);
      }
      toast.error(msg);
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
    if (deliverableStatus === 'completed') {
      if (!canManageSpecificTask(detailTask)) {
        setDeliverableError(
          'لا يمكنك اعتماد إنجاز هذه المهمة مباشرة؛ اختر «بانتظار الاعتماد» لإرسالها إلى إدارة اللجنة المختصة.'
        );
        return;
      }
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
      runDiagnosisOnPermissionError(submitErr, detailTask.id, setDeliverableDiagnosis);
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
      const msg = formatFirestoreUiError(err, 'تعذر تحديث نقطة الإنجاز.');
      setDeliverableError(msg);
      runDiagnosisOnPermissionError(err, detailTask.id, setDeliverableDiagnosis);
      toast.error(msg);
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
      const msg = formatFirestoreUiError(err, 'تعذر إضافة نقطة الإنجاز.');
      setDeliverableError(msg);
      runDiagnosisOnPermissionError(err, detailTask.id, setDeliverableDiagnosis);
      toast.error(msg);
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
        reopenedByName: userName?.trim() || 'إدارة اللجنة',
        nextStatus: 'in_progress',
        task: detailTask,
      });
      toast.success('تمت إعادة فتح المهمة وتوثيق السبب في سجل الرقابة.');
    } catch (err) {
      const msg = formatFirestoreUiError(err, 'تعذر إعادة فتح المهمة.');
      setDeliverableError(msg);
      runDiagnosisOnPermissionError(err, detailTask.id, setDeliverableDiagnosis);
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
    const canManageThis = canManageSpecificTask(task);
    if (
      !canUpdateTaskStatus({
        role: userRole,
        userUid,
        assigneeUid: task.assigneeUid,
        coAssigneeUids: task.coAssigneeUids,
        currentStatus: task.status,
        canManageTask: canManageThis,
      })
    ) {
      return;
    }
    const allowed = getAllowedNextTaskStatuses(task.status, userRole, {
      canManageTask: canManageThis,
    });
    if (!allowed.includes(nextStatus)) {
      toast.error(
        task.status === 'completed'
          ? 'لا يمكن التراجع الحر عن المهمة المكتملة؛ افتح التفاصيل لتوثيق سبب إعادة الفتح.'
          : 'هذه الحالة متاحة لإدارة اللجنة المالكة للمهمة أو المكتب التنفيذي فقط.'
      );
      return;
    }
    if (nextStatus === 'completed') {
      await handleApproveTask(task);
      return;
    }
    try {
      await updateCouncilTaskStatus(task.id, nextStatus, task);
      toast.success(`تم تحديث حالة «${task.title}» إلى «${getTaskStatusLabel(nextStatus)}».`);
    } catch (err) {
      const msg = formatFirestoreUiError(err, 'تعذر تحديث حالة المهمة.');
      setActionError(msg);
      runDiagnosisOnPermissionError(err, task.id, (d) =>
        setActionDiagnosis(d ? { taskId: task.id, diagnosis: d } : null)
      );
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
          className="p-3.5 rounded-lg bg-[#FEF2F2] dark:bg-[#3A161D] border border-[#FECACA] dark:border-[#7F1D1D] text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5] space-y-2"
        >
          <div className="flex items-start justify-between gap-3">
            <span>{actionError}</span>
            <button
              type="button"
              onClick={() => {
                setActionError(null);
                setActionDiagnosis(null);
              }}
              aria-label="إغلاق التنبيه"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {actionDiagnosis && actionDiagnosis.diagnosis.reasons.length > 0 && (
            <div className="pt-2 border-t border-[#FECACA] dark:border-[#7F1D1D] space-y-1.5 font-normal">
              <p className="font-bold">نتيجة الفحص الفوري للمهمة:</p>
              <ul className="list-disc pr-4 space-y-1 leading-relaxed">
                {actionDiagnosis.diagnosis.reasons.map((reason, idx) => (
                  <li key={idx}>{reason}</li>
                ))}
              </ul>
              {canRepairTasks && actionDiagnosis.diagnosis.isSchemaMismatch && (
                <button
                  type="button"
                  disabled={repairBusy}
                  onClick={() => void handleRepairTask(actionDiagnosis.taskId)}
                  className="mt-1.5 min-h-[36px] inline-flex items-center px-3.5 py-1.5 rounded-lg bg-[#B91C1C] text-white text-xs font-bold hover:bg-[#991B1B] disabled:opacity-50"
                >
                  {repairBusy ? 'جارٍ إصلاح سجل المهمة...' : 'إصلاح وإعادة بناء سجل المهمة'}
                </button>
              )}
            </div>
          )}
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
          summary="اربط مهام لجنتك مباشرة بصفحة الفعالية أو المبادرة لمتابعة التنفيذ الميداني."
          steps={[
            {
              id: 'to-events',
              label: 'الفعاليات المرتبطة',
              onClick: () => onNavigate('events'),
              primary: userRole !== 'super_admin',
            },
            {
              id: 'to-initiatives',
              label: 'المبادرات والدورات',
              onClick: () => onNavigate('initiatives'),
            },
            ...(userRole === 'super_admin'
              ? [
                  {
                    id: 'to-showcase',
                    label: 'حصاد الفصل والأرشيف',
                    onClick: () => onNavigate('showcase'),
                    primary: true,
                  },
                ]
              : []),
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
        <TaskActionRequiredPanel
          actionQueue={actionQueue}
          lifecycleBusy={lifecycleBusy}
          onAcceptTask={(task) => void handleAcceptTask(task)}
          onApproveTask={(task) => void handleApproveTask(task)}
          onOpenDetail={(taskId) => setDetailTaskId(taskId)}
        />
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
            aria-label="تصفية حسب الاستحقاق"
            value={dueFilter}
            onChange={(e) => setDueFilter(e.target.value as 'all' | 'overdue' | 'due_48h')}
            className="min-h-[38px] rounded-lg border border-[#C8DFEF] dark:border-[#334155] bg-white/95 dark:bg-[#0B1120] px-3 py-2 text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9]"
          >
            <option value="all">كل المواعيد</option>
            <option value="overdue">متأخرة فقط ({overdueTasksCount})</option>
            <option value="due_48h">مستحقة خلال 48 ساعة ({dueSoonTasksCount})</option>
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
        <TasksBoardView
          boardColumns={boardColumns}
          filteredTasks={filteredTasks}
          userUid={userUid}
          userRole={userRole}
          hasCouncilAccess={hasCouncilAccess}
          canManageSpecificTask={canManageSpecificTask}
          lifecycleBusy={lifecycleBusy}
          onAcceptTask={(item) => void handleAcceptTask(item)}
          onOpenDetail={(taskId) => setDetailTaskId(taskId)}
          onStatusChange={(item, st) => void handleStatusChange(item, st)}
          onEdit={openEditModal}
          onCancelTask={(item) => void handleCancelTask(item)}
          onDelete={(item) => void handleDeleteTask(item)}
          onNavigate={onNavigate}
        />
      ) : viewMode === 'timeline' ? (
        <TasksTimelineView
          filteredTasks={filteredTasks}
          userUid={userUid}
          userRole={userRole}
          hasCouncilAccess={hasCouncilAccess}
          canManageSpecificTask={canManageSpecificTask}
          lifecycleBusy={lifecycleBusy}
          onAcceptTask={(item) => void handleAcceptTask(item)}
          onOpenDetail={(taskId) => setDetailTaskId(taskId)}
          onStatusChange={(item, st) => void handleStatusChange(item, st)}
          onEdit={openEditModal}
          onCancelTask={(item) => void handleCancelTask(item)}
          onDelete={(item) => void handleDeleteTask(item)}
          onNavigate={onNavigate}
        />
      ) : (
        <TasksTableView
          filteredTasks={filteredTasks}
          userUid={userUid}
          userRole={userRole}
          canManageTasks={canManageTasks}
          canManageSpecificTask={canManageSpecificTask}
          onOpenDetail={(taskId) => setDetailTaskId(taskId)}
          onStatusChange={(item, st) => void handleStatusChange(item, st)}
          onEdit={openEditModal}
          onCancelTask={(item) => void handleCancelTask(item)}
          onDelete={(item) => void handleDeleteTask(item)}
        />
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
        workloadMap={workloadMap}
        formError={formError}
        formDiagnosis={formDiagnosis}
        canRepairTask={canRepairTasks && Boolean(editingTask)}
        repairBusy={repairBusy}
        onRepairTask={editingTask ? () => void handleRepairTask(editingTask.id) : undefined}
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
        deliverableDiagnosis={deliverableDiagnosis}
        canRepairTask={canRepairTasks && Boolean(detailTask)}
        repairBusy={repairBusy}
        onRepairTask={detailTask ? () => void handleRepairTask(detailTask.id) : undefined}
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
