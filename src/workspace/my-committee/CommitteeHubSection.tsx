/**
 * مساحة فريق الاتحاد · فريق لجنتي وإدارة اللجان
 * أبرز الصادرات: CommitteeHubSection
 */
import {
  Award,
  Bell,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Compass,
  Crown,
  Layers,
  Megaphone,
  Palette,
  Play,
  Plus,
  Printer,
  Send,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { createNotificationBroadcast, acceptCouncilTask } from '../../core/services/operationsService';
import type {
  AcademicEvent,
  Committee,
  CouncilTask,
  Initiative,
  MediaStudioPrefill,
  MediaStudioTab,
  MemberDirectoryEntry,
  NavSection,
  NewsDraftPrefill,
  NotificationItem,
  TaskForce,
  TaskPrefill,
  UserProfile,
  UserRole,
} from '../../types/itsu';
import {
  buildCommitteeHandoverSummary,
  buildVolunteerExperienceSummary,
  formatFriendlyCompletionSummary,
  getCommitteeQuickStartSteps,
  resolveCommitteeToolMode,
  type QuickStartActionKind,
} from '../../utils/committees/committeeTools';
import { COMMITTEE_HUB_TOOL_GUIDES } from '../../utils/management/memberOnboarding';
import { isTaskOverdue } from '../../utils/management/metrics';
import {
  canBroadcastNotification,
  getRoleLabel,
  hasMinRole,
  validateNotificationInput,
} from '../../utils/rbac/rbac';
import {
  getTaskCapabilityLabel,
  isTaskActiveStatus,
  isTaskParticipant,
} from '../../utils/committees/taskWorkflow';
import { CommitteeEmblem } from '../../core/ui/CommitteeEmblem';
import { CommitteeHandoverModal } from './CommitteeHandoverModal';
import { MemberToolAccessCard } from './MemberToolAccessCard';
import { VolunteerRecordModal } from './VolunteerRecordModal';
import { ContextHelpButton } from '../../core/ui/ContextHelpButton';
import { SectionVisualBanner } from '../../core/ui/SectionVisualBanner';
import { useToast } from '../../core/ui/ToastProvider';
import { canAccessStudio, STUDIO_MAP } from '../../utils/committees/studioCore';
import type { StudioId } from '../../types/itsu';

interface CommitteeHubSectionProps {
  committees: Committee[];
  memberDirectory: MemberDirectoryEntry[];
  tasks: CouncilTask[];
  events: AcademicEvent[];
  initiatives: Initiative[];
  taskForces: TaskForce[];
  visibleNotifications: NotificationItem[];
  userUid: string | null;
  userName: string | null;
  userRole: UserRole;
  userCommitteeId?: string;
  initialCommitteeId?: string;
  activeTermLabel?: string;
  userProfile: UserProfile | null;
  onNavigate: (section: NavSection) => void;
  onOpenTask: (taskId: string) => void;
  onOpenActivityTask?: (prefill: TaskPrefill) => void;
  onOpenNewsDraft?: (prefill: NewsDraftPrefill) => void;
  onSelectMediaStudioTab?: (tab: MediaStudioTab, prefill?: MediaStudioPrefill) => void;
  onOpenOnboardingTour?: () => void;
  onRequireAuth: () => void;
}

export function CommitteeHubSection({
  committees,
  memberDirectory,
  tasks,
  events,
  initiatives,
  taskForces,
  visibleNotifications,
  userUid,
  userName,
  userRole,
  userCommitteeId,
  initialCommitteeId,
  activeTermLabel = '2026 / 2027',
  userProfile,
  onNavigate,
  onOpenTask,
  onOpenActivityTask,
  onOpenNewsDraft,
  onSelectMediaStudioTab,
  onOpenOnboardingTour,
  onRequireAuth,
}: CommitteeHubSectionProps) {
  const toast = useToast();
  const activeCommittees = useMemo(
    () => committees.filter((c) => c.isActive !== false).sort((a, b) => a.order - b.order),
    [committees]
  );

  const memberMatchedCommittee = useMemo(() => {
    if (activeCommittees.length === 0) return null;
    if (initialCommitteeId) {
      const byInit = activeCommittees.find((c) => c.id === initialCommitteeId);
      if (byInit) return byInit;
    }
    if (userCommitteeId) {
      const byId = activeCommittees.find((c) => c.id === userCommitteeId);
      if (byId) return byId;
    }
    if (userUid) {
      const byLeader = activeCommittees.find(
        (c) => c.headUid === userUid || c.deputyHeadUid === userUid
      );
      if (byLeader) return byLeader;
    }
    const interest = userProfile?.committeeInterest?.trim();
    if (interest) {
      const byInterest = activeCommittees.find((c) => c.name.trim() === interest);
      if (byInterest) return byInterest;
    }
    return null;
  }, [activeCommittees, initialCommitteeId, userCommitteeId, userUid, userProfile?.committeeInterest]);

  const canSwitchCommittees = hasMinRole(userRole, 'executive') || !memberMatchedCommittee;
  const [selectedCommitteeId, setSelectedCommitteeId] = useState<string>(
    () => initialCommitteeId || memberMatchedCommittee?.id || activeCommittees[0]?.id || ''
  );

  useEffect(() => {
    if (initialCommitteeId) {
      const exists = activeCommittees.find(c => c.id === initialCommitteeId);
      if (exists) {
        setSelectedCommitteeId(initialCommitteeId);
        return;
      }
    }
    if (memberMatchedCommittee && !hasMinRole(userRole, 'executive')) {
      setSelectedCommitteeId(memberMatchedCommittee.id);
      return;
    }
    if (!selectedCommitteeId && (memberMatchedCommittee || activeCommittees[0])) {
      setSelectedCommitteeId(initialCommitteeId || memberMatchedCommittee?.id || activeCommittees[0]?.id || '');
    }
  }, [initialCommitteeId, memberMatchedCommittee, activeCommittees, userRole, selectedCommitteeId]);

  const selectedCommittee = useMemo(
    () =>
      activeCommittees.find((c) => c.id === selectedCommitteeId) ??
      memberMatchedCommittee ??
      activeCommittees[0] ??
      null,
    [activeCommittees, selectedCommitteeId, memberMatchedCommittee]
  );

  const [directiveOpen, setDirectiveOpen] = useState(false);
  const [directiveTitle, setDirectiveTitle] = useState('');
  const [directiveBody, setDirectiveBody] = useState('');
  const [directiveUrgent, setDirectiveUrgent] = useState(false);
  const [directiveError, setDirectiveError] = useState<string | null>(null);
  const [postingDirective, setPostingDirective] = useState(false);
  const [acceptingTaskId, setAcceptingTaskId] = useState<string | null>(null);
  const [handoverOpen, setHandoverOpen] = useState(false);
  const [volunteerOpen, setVolunteerOpen] = useState(false);
  const quickStartKey = `itsu_hub_quickstart_dismissed_${userRole}`;
  const [quickStartVisible, setQuickStartVisible] = useState(() => {
    if (typeof window === 'undefined') return true;
    try {
      return window.localStorage.getItem(quickStartKey) !== '1';
    } catch {
      return true;
    }
  });

  const handleDismissQuickStart = useCallback(() => {
    setQuickStartVisible(false);
    try {
      window.localStorage.setItem(quickStartKey, '1');
    } catch {
      // ignore storage errors
    }
  }, [quickStartKey]);

  const handleRestoreQuickStart = useCallback(() => {
    setQuickStartVisible(true);
    try {
      window.localStorage.removeItem(quickStartKey);
    } catch {
      // ignore storage errors
    }
  }, [quickStartKey]);

  const handleQuickStartAction = useCallback(
    (actionKind: QuickStartActionKind) => {
      switch (actionKind) {
        case 'tasks':
          onNavigate('tasks');
          break;
        case 'tools': {
          const studioId = selectedCommittee?.id as StudioId | undefined;
          if (
            studioId &&
            STUDIO_MAP[studioId] &&
            studioId !== 'presidency' &&
            canAccessStudio({ studioId, role: userRole, userCommitteeId })
          ) {
            onNavigate(STUDIO_MAP[studioId].section);
          } else {
            onNavigate('tasks');
          }
          break;
        }
        case 'events':
          onNavigate('events');
          break;
        case 'resources':
          onNavigate('resources');
          break;
        case 'media_studio':
          if (onSelectMediaStudioTab) {
            onSelectMediaStudioTab('gallery');
          } else {
            onNavigate('media_studio');
          }
          break;
        case 'handover':
          setHandoverOpen(true);
          break;
      }
    },
    [onNavigate, onSelectMediaStudioTab, selectedCommittee, userRole, userCommitteeId]
  );

  const toolMode = selectedCommittee
    ? resolveCommitteeToolMode(selectedCommittee.id, selectedCommittee.name)
    : 'general';
  const quickStartSteps = useMemo(
    () => getCommitteeQuickStartSteps(userRole, toolMode),
    [userRole, toolMode]
  );
  const presidentCommittee = useMemo(
    () => activeCommittees.find((c) => c.id === 'presidency') ?? null,
    [activeCommittees]
  );
  const showPresidentContextStrip = Boolean(
    userRole === 'super_admin' &&
      selectedCommittee &&
      selectedCommittee.id !== 'presidency'
  );
  const handoverSummary = useMemo(() => {
    if (!selectedCommittee) return null;
    return buildCommitteeHandoverSummary({
      committee: selectedCommittee,
      members: memberDirectory,
      tasks,
      events,
      initiatives,
      resources: [],
      partners: [],
    });
  }, [selectedCommittee, memberDirectory, tasks, events, initiatives]);

  const volunteerSummary = useMemo(() => {
    if (!userUid || !selectedCommittee) return null;
    return buildVolunteerExperienceSummary({
      memberUid: userUid,
      memberName: userName || userProfile?.fullName || 'عضو اللجنة',
      roleLabel: getRoleLabel(userRole),
      committeeName: selectedCommittee.name,
      termLabel: activeTermLabel,
      tasks,
      events,
      initiatives,
    });
  }, [userUid, userName, userProfile?.fullName, userRole, selectedCommittee, activeTermLabel, tasks, events, initiatives]);

  const canCreateCommitteeTask = Boolean(
    onOpenActivityTask &&
      selectedCommittee &&
      (hasMinRole(userRole, 'executive') ||
        (hasMinRole(userRole, 'committee_deputy') &&
          (selectedCommittee.id === userCommitteeId ||
            selectedCommittee.headUid === userUid ||
            selectedCommittee.deputyHeadUid === userUid)))
  );

  const handleOpenCommitteeNewTask = useCallback(() => {
    if (!onOpenActivityTask || !selectedCommittee) return;
    onOpenActivityTask({
      title: `مهمة ضمن ${selectedCommittee.name}: `,
      committeeId: selectedCommittee.id,
    });
  }, [onOpenActivityTask, selectedCommittee]);

  const handleOpenMediaDesignRequest = useCallback(() => {
    if (!onOpenActivityTask || !selectedCommittee) return;
    const mediaCommittee = activeCommittees.find(
      (c) => c.id === 'media' || resolveCommitteeToolMode(c.id, c.name) === 'media'
    );
    onOpenActivityTask({
      title: `طلب تصميم: ${selectedCommittee.name}`,
      committeeId: mediaCommittee?.id ?? 'media',
    });
  }, [onOpenActivityTask, selectedCommittee, activeCommittees]);

  const canPostDirective = Boolean(
    userUid &&
      selectedCommittee &&
      (hasMinRole(userRole, 'executive') ||
        (canBroadcastNotification(userRole) &&
          (selectedCommittee.id === userCommitteeId ||
            selectedCommittee.headUid === userUid ||
            selectedCommittee.deputyHeadUid === userUid)))
  );

  const committeeDirectives = useMemo(() => {
    if (!selectedCommittee) return [];
    return visibleNotifications.filter(
      (n) =>
        n.targetAudience === 'committee_members' &&
        (n.committeeId === selectedCommittee.id ||
          (n.committeeName && n.committeeName.trim() === selectedCommittee.name.trim()))
    );
  }, [visibleNotifications, selectedCommittee]);

  const committeeTasks = useMemo(() => {
    if (!selectedCommittee) return [];
    return tasks.filter(
      (t) =>
        t.committeeId === selectedCommittee.id ||
        t.committeeName.trim() === selectedCommittee.name.trim()
    );
  }, [tasks, selectedCommittee]);

  const activeCommitteeTasks = useMemo(() => {
    const active = committeeTasks.filter((t) => isTaskActiveStatus(t.status));
    return active.sort((a, b) => {
      const aMine = isTaskParticipant(a, userUid) ? 1 : 0;
      const bMine = isTaskParticipant(b, userUid) ? 1 : 0;
      if (aMine !== bMine) return bMine - aMine;
      return a.dueDate.localeCompare(b.dueDate);
    });
  }, [committeeTasks, userUid]);

  const completedCommitteeTasksCount = useMemo(
    () => committeeTasks.filter((t) => t.status === 'completed').length,
    [committeeTasks]
  );

  const committeeEvents = useMemo(() => {
    if (!selectedCommittee) return [];
    return events.filter(
      (ev) =>
        (ev.committeeId === selectedCommittee.id ||
          ev.committeeName.trim() === selectedCommittee.name.trim()) &&
        ev.status !== 'completed'
    );
  }, [events, selectedCommittee]);

  const committeeInitiatives = useMemo(() => {
    if (!selectedCommittee) return [];
    return initiatives.filter(
      (ini) =>
        (ini.committeeId === selectedCommittee.id ||
          ini.committeeName.trim() === selectedCommittee.name.trim()) &&
        ini.status !== 'ended'
    );
  }, [initiatives, selectedCommittee]);

  const committeeTaskForces = useMemo(() => {
    if (!selectedCommittee) return [];
    return taskForces.filter(
      (tf) =>
        tf.status === 'active' &&
        (tf.committeeId === selectedCommittee.id ||
          tf.committeeName.trim() === selectedCommittee.name.trim())
    );
  }, [taskForces, selectedCommittee]);

  const memberRosterRows = useMemo(() => {
    if (!selectedCommittee) return [];
    const targetName = selectedCommittee.name.trim();
    const matched = memberDirectory.filter(
      (m) =>
        m.membershipStatus === 'active' &&
        (m.committeeInterest?.trim() === targetName ||
          m.uid === selectedCommittee.headUid ||
          m.uid === selectedCommittee.deputyHeadUid)
    );

    return matched
      .map((member) => {
        const myCompleted = tasks.filter(
          (t) => t.status === 'completed' && isTaskParticipant(t, member.uid)
        ).length;
        const myActive = tasks.filter(
          (t) => isTaskActiveStatus(t.status) && isTaskParticipant(t, member.uid)
        ).length;
        const coordinatedCount =
          events.filter(
            (ev) =>
              ev.directorUid === member.uid ||
              (Array.isArray(ev.organizerUids) && ev.organizerUids.includes(member.uid))
          ).length +
          initiatives.filter(
            (ini) =>
              ini.directorUid === member.uid ||
              (Array.isArray(ini.organizerUids) && ini.organizerUids.includes(member.uid))
          ).length;

        const isHead = selectedCommittee.headUid === member.uid;
        const isDeputy = selectedCommittee.deputyHeadUid === member.uid;

        return {
          ...member,
          completedCount: myCompleted,
          activeCount: myActive,
          coordinatedCount,
          committeePosition: isHead
            ? 'رئيس اللجنة'
            : isDeputy
              ? 'نائب رئيس اللجنة'
              : getRoleLabel(member.role),
        };
      })
      .sort((a, b) => {
        if (b.completedCount !== a.completedCount) return b.completedCount - a.completedCount;
        if (b.coordinatedCount !== a.coordinatedCount) {
          return b.coordinatedCount - a.coordinatedCount;
        }
        return a.fullName.localeCompare(b.fullName, 'ar');
      });
  }, [selectedCommittee, memberDirectory, tasks, events, initiatives]);

  const handlePostDirective = async (e: FormEvent) => {
    e.preventDefault();
    if (!userUid || !selectedCommittee) return;
    setDirectiveError(null);
    const err = validateNotificationInput({
      title: directiveTitle,
      body: directiveBody,
    });
    if (err) {
      setDirectiveError(err);
      return;
    }

    setPostingDirective(true);
    try {
      await createNotificationBroadcast({
        title: directiveTitle.trim(),
        body: directiveBody.trim(),
        category: 'تعميم إداري',
        targetAudience: 'committee_members',
        committeeId: selectedCommittee.id,
        committeeName: selectedCommittee.name,
        authorUid: userUid,
        authorName: userName || userProfile?.fullName || 'قيادة اللجنة',
        isUrgent: directiveUrgent,
      });
      toast.success('تم نشر التوجيه للجنة', `وصل التعميم إلى غرفة ${selectedCommittee.name}.`);
      setDirectiveTitle('');
      setDirectiveBody('');
      setDirectiveUrgent(false);
      setDirectiveOpen(false);
    } catch (postErr) {
      setDirectiveError(
        postErr instanceof Error ? postErr.message : 'تعذر نشر توجيه اللجنة حالياً.'
      );
    } finally {
      setPostingDirective(false);
    }
  };

  const handleQuickAcceptTask = async (task: CouncilTask) => {
    if (!userUid) return;
    setAcceptingTaskId(task.id);
    try {
      await acceptCouncilTask({
        task,
        actorUid: userUid,
        actorName: userName || userProfile?.fullName || task.assigneeName,
      });
      toast.success('تم استلام المهمة', `بدأت العمل رسمياً على: ${task.title}`);
    } catch (acceptErr) {
      toast.error(
        'تعذر استلام المهمة',
        acceptErr instanceof Error ? acceptErr.message : 'حاول مرة أخرى.'
      );
    } finally {
      setAcceptingTaskId(null);
    }
  };

  if (!userUid) {
    return (
      <div className="space-y-6">
        <SectionVisualBanner section="committee_hub" icon={Users} />
        <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-10 text-center space-y-4">
          <div className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            يلزم تسجيل الدخول للوصول إلى غرفة لجنتك
          </div>
          <p className="text-sm text-[#475569] dark:text-[#CBD5E1] max-w-md mx-auto">
            تجمع غرفة اللجنة توجيهات القيادة، مهام الفريق، والفعاليات الجارية للأعضاء المعتمدين.
          </p>
          <button
            type="button"
            onClick={onRequireAuth}
            className="min-h-[44px] px-5 py-2.5 rounded-lg itsu-btn-theme-gradient text-sm font-semibold whitespace-nowrap"
          >
            تسجيل الدخول
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <SectionVisualBanner
        section="committee_hub"
        icon={Users}
        titleOverride={selectedCommittee ? `غرفة ${selectedCommittee.name}` : undefined}
        rightSlot={
          <div className="flex flex-wrap items-center gap-2">
            {onOpenOnboardingTour && (
              <button
                type="button"
                onClick={onOpenOnboardingTour}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#334155] dark:text-[#CBD5E1] text-xs font-semibold hover:border-[#0284C7] whitespace-nowrap"
              >
                <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                <span>جولة تعريفية</span>
              </button>
            )}
            {!quickStartVisible && selectedCommittee && (
              <button
                type="button"
                onClick={handleRestoreQuickStart}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3 rounded-lg border border-[#BAE6FD] dark:border-[#1E466C] bg-[#F0F9FF] dark:bg-[#0C2238] text-[#0369A1] dark:text-[#38BDF8] text-xs font-semibold whitespace-nowrap"
              >
                <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                <span>دليل سريع</span>
              </button>
            )}
            {selectedCommittee && (
              <button
                type="button"
                onClick={() => setVolunteerOpen(true)}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3 rounded-lg border border-[#A7F3D0] dark:border-[#155E4B] bg-[#ECFDF5] dark:bg-[#0B2922] text-[#047857] dark:text-[#34D399] text-xs font-semibold hover:bg-[#D1FAE5] dark:hover:bg-[#134E4A] whitespace-nowrap"
              >
                <Award className="w-3.5 h-3.5" aria-hidden="true" />
                <span>سجل التطوع والخبرة</span>
              </button>
            )}
            {selectedCommittee && (
              <button
                type="button"
                onClick={() => setHandoverOpen(true)}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] text-xs font-semibold hover:border-[#0284C7] whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                <span>ورقة التسليم</span>
              </button>
            )}
            {canSwitchCommittees && activeCommittees.length > 1 && (
              <div className="flex items-center gap-2">
                <label
                  htmlFor="committee-hub-switcher"
                  className="text-xs font-semibold text-[#334155] dark:text-[#CBD5E1] whitespace-nowrap"
                >
                  عرض اللجنة:
                </label>
                <select
                  id="committee-hub-switcher"
                  value={selectedCommittee?.id ?? ''}
                  onChange={(e) => setSelectedCommitteeId(e.target.value)}
                  className="min-h-[40px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-1.5 text-xs font-semibold"
                >
                  {activeCommittees.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <ContextHelpButton
              title="فريق لجنتي"
              summary="هذا القسم مخصّص لتنظيم الفريق البشري فقط: الأعضاء، المهام، والتعاميم. أما الأدوات التخصصية لكل لجنة فتجدها داخل «الاستوديو» من الشريط الجانبي."
              steps={[
                'راجع قائمة أعضاء لجنتك وأدوارهم ومسؤولياتهم الحالية.',
                'تابع المهام المفتوحة والتعاميم الموجهة للفريق.',
                'افتح استوديو لجنتك الموحد لاستخدام الأدوات التخصصية والتقنية.',
              ]}
            />
          </div>
        }
      >
        {selectedCommittee && (
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#334155] dark:text-[#CBD5E1]">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
              <CommitteeEmblem
                committeeId={selectedCommittee.id}
                committeeName={selectedCommittee.name}
                size={34}
              />
              <span>
                رئيس اللجنة:{' '}
                <strong className="text-[#0F172A] dark:text-[#F1F5F9]">
                  {selectedCommittee.headName}
                </strong>
              </span>
              {selectedCommittee.deputyHeadName && (
                <span>
                  النائب:{' '}
                  <strong className="text-[#0F172A] dark:text-[#F1F5F9]">
                    {selectedCommittee.deputyHeadName}
                  </strong>
                </span>
              )}
            </div>
            <p className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
              {selectedCommittee.description}
            </p>
          </div>
        )}
      </SectionVisualBanner>

      {showPresidentContextStrip && selectedCommittee && (
        <div className="rounded-xl border border-[#FDE68A] dark:border-[#6B4811] bg-[#FFFBEB] dark:bg-[#2E210A]/60 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-[#92400E] dark:text-[#FCD34D] font-semibold">
            <Crown className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              أنت تعمل الآن داخل: <strong>{selectedCommittee.name}</strong> (بصلاحية رئيس الاتحاد)
            </span>
          </div>
          {presidentCommittee && (
            <button
              type="button"
              onClick={() => setSelectedCommitteeId(presidentCommittee.id)}
              className="min-h-[34px] px-3 rounded-lg border border-[#F59E0B]/40 bg-white dark:bg-[#0E1C2F] text-[#92400E] dark:text-[#FCD34D] font-bold hover:bg-[#FEF3C7] dark:hover:bg-[#3A290D] whitespace-nowrap"
            >
              العودة للرئاسة
            </button>
          )}
        </div>
      )}

      {selectedCommittee && (() => {
        const matchedStudio = STUDIO_MAP[selectedCommittee.id as StudioId];
        if (!matchedStudio) return null;
        const canOpen = canAccessStudio({
          studioId: matchedStudio.id,
          role: userRole,
          userCommitteeId,
        });
        if (!canOpen) return null;
        return (
          <div
            data-studio-theme={matchedStudio.id}
            className="rounded-xl border itsu-studio-surface px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
          >
            <div className="space-y-0.5 min-w-0">
              <div className="font-extrabold truncate">
                هذه الصفحة مخصصة للفريق (الأعضاء، المهام، والتعاميم)
              </div>
              <p className="opacity-85 text-[11px] leading-relaxed">
                لأدوات {selectedCommittee.name} المتخصصة والطباعة والملفات، افتح الاستوديو المخصّص مباشرة.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate(matchedStudio.section)}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 rounded-lg border itsu-studio-btn-active text-xs font-bold whitespace-nowrap shrink-0 transition-colors"
            >
              <span>فتح {matchedStudio.label}</span>
            </button>
          </div>
        );
      })()}

      {!selectedCommittee ? (
        <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-10 text-center text-sm text-[#475569] dark:text-[#94A3B8]">
          لم يتم ربط حسابك بلجنة محددة بعد. يمكنك التواصل مع الأمانة العامة أو إدارة اللجان لتعيين لجنتك.
        </div>
      ) : (
        <>
          {/* Clean KPI Overview Bar with Smart Cold-Start Copy */}
          {(() => {
            const totalTasksCount = activeCommitteeTasks.length + completedCommitteeTasksCount;
            const completionSummary = formatFriendlyCompletionSummary(
              completedCommitteeTasksCount,
              totalTasksCount,
              'أول مهمة تصنع فارقاً'
            );
            const activitiesTotal = committeeEvents.length + committeeInitiatives.length;
            return (
              <section
                aria-label="ملخص مؤشرات اللجنة"
                className="grid grid-cols-2 lg:grid-cols-4 gap-3.5"
              >
                <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-4 space-y-1">
                  <div className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
                    أعضاء اللجنة النشطون
                  </div>
                  <div className="font-display font-mono-tabular text-2xl font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
                    {memberRosterRows.length}
                  </div>
                  <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                    {memberRosterRows.length === 0 ? 'بانتظار ضم الأعضاء' : 'عضو مفعّل بالفريق'}
                  </div>
                </div>

                <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-4 space-y-1">
                  <div className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
                    المهام الجارية حالياً
                  </div>
                  <div className="font-display font-mono-tabular text-2xl font-extrabold text-[#0284C7] dark:text-[#38BDF8]">
                    {activeCommitteeTasks.length}
                  </div>
                  <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                    {activeCommitteeTasks.length === 0 ? 'لا توجد تكليفات عالقة' : 'قيد التنفيذ أو الاعتماد'}
                  </div>
                </div>

                <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-4 space-y-1">
                  <div className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
                    إنجاز مهام اللجنة
                  </div>
                  <div
                    className={`font-display font-mono-tabular font-extrabold text-[#047857] dark:text-[#34D399] ${
                      completionSummary.isEmpty ? 'text-lg pt-1' : 'text-2xl'
                    }`}
                  >
                    {completionSummary.headline}
                  </div>
                  <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                    {completionSummary.detail}
                  </div>
                </div>

                <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-4 space-y-1">
                  <div className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
                    الأنشطة والمبادرات المفتوحة
                  </div>
                  <div className="font-display font-mono-tabular text-2xl font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
                    {activitiesTotal}
                  </div>
                  <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                    {activitiesTotal === 0 ? 'جاهز لإطلاق أول نشاط' : 'فعاليات ومبادرات نشطة'}
                  </div>
                </div>
              </section>
            );
          })()}

          {/* Collapsible 3-step Role Quick Start Guide */}
          {quickStartVisible && (
            <section className="rounded-xl border border-[#BAE6FD] dark:border-[#1E466C] bg-[#F0F9FF]/70 dark:bg-[#0C2238]/60 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-[#0369A1] dark:text-[#38BDF8]">
                  <Compass className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>بداية سريعة في 3 خطوات — {selectedCommittee.name}</span>
                </div>
                <button
                  type="button"
                  onClick={handleDismissQuickStart}
                  aria-label="إخفاء دليل البداية السريعة"
                  className="p-1.5 rounded-lg text-[#475569] dark:text-[#94A3B8] hover:bg-white/70 dark:hover:bg-[#132E4B]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                {quickStartSteps.map((step, idx) => (
                  <div
                    key={step.id}
                    className="rounded-lg bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] p-3 flex flex-col justify-between gap-2.5"
                  >
                    <div className="space-y-1">
                      <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                        <span className="font-mono-tabular text-[#0284C7] dark:text-[#38BDF8] ml-1.5">
                          {idx + 1}.
                        </span>
                        {step.title}
                      </div>
                      <p className="text-[11px] text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                        {step.hint}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleQuickStartAction(step.actionKind)}
                      className="self-start min-h-[34px] px-3 rounded-lg border border-[#BAE6FD] dark:border-[#1E466C] bg-[#F0F9FF] dark:bg-[#0C2238] text-[#0369A1] dark:text-[#38BDF8] text-[11px] font-bold hover:bg-[#E0F2FE] dark:hover:bg-[#133254] transition-colors"
                    >
                      {step.actionLabel}
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Concise 1-line guide explaining each committee tool/report */}
          <section
            aria-label="دليل أدوات فريق اللجنة"
            className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs"
          >
            {COMMITTEE_HUB_TOOL_GUIDES.map((guide) => (
              <div
                key={guide.id}
                className="rounded-xl border border-[#E2E8F0] dark:border-[#203959] bg-white dark:bg-[#0E1C2F] px-4 py-3 space-y-0.5"
              >
                <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  {guide.title}
                </div>
                <p className="text-[11px] text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                  {guide.description}
                </p>
              </div>
            ))}
          </section>

          {(() => {
            const studioId = selectedCommittee.id as StudioId;
            const meta = studioId !== 'presidency' ? STUDIO_MAP[studioId] : null;
            const canOpenTools =
              Boolean(meta) &&
              canAccessStudio({
                studioId,
                role: userRole,
                userCommitteeId,
                hasMediaPermission: studioId === 'media' && userCommitteeId === 'media',
              });
            if (!meta || !canOpenTools) return null;
            return (
              <div className="rounded-xl border border-[#E2E8F0] dark:border-[#203959] bg-white dark:bg-[#0E1C2F] px-5 py-4 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    {meta.label}
                  </div>
                  <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
                    {meta.description}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate(meta.section)}
                  className="min-h-[40px] px-4 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold whitespace-nowrap"
                >
                  فتح {meta.label}
                </button>
              </div>
            );
          })()}

          {(() => {
            const mappedStudioId = selectedCommittee.id as StudioId;
            if (
              mappedStudioId !== 'technical' &&
              mappedStudioId !== 'academic' &&
              mappedStudioId !== 'activities' &&
              mappedStudioId !== 'pr'
            ) {
              return null;
            }
            const canManageTools =
              userRole === 'super_admin' ||
              hasMinRole(userRole, 'executive') ||
              (hasMinRole(userRole, 'committee_head') &&
                Boolean(userUid) &&
                selectedCommittee.headUid === userUid);
            if (!canManageTools) return null;
            return (
              <MemberToolAccessCard
                committee={selectedCommittee}
                studioId={mappedStudioId}
                members={memberRosterRows}
                canManage={canManageTools}
              />
            );
          })()}

          {/* Directives Wall + Active Tasks */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Committee Directives Wall */}
            <section className="lg:col-span-5 bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E2E8F0] dark:border-[#203959]">
                <div className="flex items-center gap-2">
                  <Megaphone className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
                  <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    توجيهات وإعلانات اللجنة ({committeeDirectives.length})
                  </h2>
                </div>
                {canPostDirective && (
                  <button
                    type="button"
                    onClick={() => setDirectiveOpen((prev) => !prev)}
                    className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] text-white text-xs font-semibold whitespace-nowrap hover:bg-[#1E293B] dark:hover:bg-[#0369A1]"
                  >
                    {directiveOpen ? 'إغلاق' : '+ نشر توجيه'}
                  </button>
                )}
              </div>

              {directiveOpen && canPostDirective && (
                <form
                  onSubmit={(e) => void handlePostDirective(e)}
                  className="p-3.5 rounded-lg bg-[#F8FAFC] dark:bg-[#102238] space-y-3"
                >
                  {directiveError && (
                    <div
                      role="alert"
                      className="text-xs text-[#B91C1C] dark:text-[#FCA5A5] font-medium"
                    >
                      {directiveError}
                    </div>
                  )}
                  <div>
                    <label
                      htmlFor="hub-directive-title"
                      className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1"
                    >
                      عنوان التوجيه
                    </label>
                    <input
                      id="hub-directive-title"
                      type="text"
                      value={directiveTitle}
                      onChange={(e) => setDirectiveTitle(e.target.value)}
                      placeholder="مثال: اجتماع تحضيري لمسابقة البرمجة"
                      className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="hub-directive-body"
                      className="block text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-1"
                    >
                      نص التوجيه لأعضاء اللجنة
                    </label>
                    <textarea
                      id="hub-directive-body"
                      rows={3}
                      value={directiveBody}
                      onChange={(e) => setDirectiveBody(e.target.value)}
                      placeholder="تفاصيل التكليف، الموعد، والمطلوب من أعضاء اللجنة..."
                      className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-2 text-xs"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <label className="inline-flex items-center gap-2 text-xs text-[#334155] dark:text-[#CBD5E1] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={directiveUrgent}
                        onChange={(e) => setDirectiveUrgent(e.target.checked)}
                        className="rounded border-[#CBD5E1]"
                      />
                      <span>توجيه عاجل</span>
                    </label>
                    <button
                      type="submit"
                      disabled={postingDirective}
                      className="min-h-[38px] inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46] disabled:opacity-50 whitespace-nowrap"
                    >
                      <Send className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{postingDirective ? 'جارٍ الإرسال...' : 'إرسال للجنة'}</span>
                    </button>
                  </div>
                </form>
              )}

              {committeeDirectives.length === 0 ? (
                <div className="py-8 text-center text-xs text-[#475569] dark:text-[#94A3B8]">
                  لا توجد توجيهات منشورة لهذه اللجنة حالياً.
                </div>
              ) : (
                <div className="divide-y divide-[#E2E8F0] dark:divide-[#203959]">
                  {committeeDirectives.slice(0, 6).map((item) => (
                    <article key={item.id} className="py-3.5 first:pt-0 last:pb-0 space-y-1">
                      <div className="flex items-center justify-between gap-2 text-[11px] text-[#475569] dark:text-[#94A3B8]">
                        <div className="flex items-center gap-1.5">
                          <Bell
                            className={`w-3.5 h-3.5 ${
                              item.isUrgent
                                ? 'text-[#B91C1C] dark:text-[#FCA5A5]'
                                : 'text-[#0284C7] dark:text-[#38BDF8]'
                            }`}
                            aria-hidden="true"
                          />
                          <span
                            className={
                              item.isUrgent
                                ? 'font-bold text-[#B91C1C] dark:text-[#FCA5A5]'
                                : 'font-semibold text-[#0369A1] dark:text-[#38BDF8]'
                            }
                          >
                            {item.isUrgent ? 'توجيه عاجل' : item.authorName}
                          </span>
                        </div>
                        <span className="font-mono-tabular">{item.createdAt.slice(0, 10)}</span>
                      </div>
                      <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                        {item.title}
                      </h3>
                      <p className="text-xs text-[#475569] dark:text-[#CBD5E1] leading-relaxed whitespace-pre-line">
                        {item.body}
                      </p>
                    </article>
                  ))}
                </div>
              )}
            </section>

            {/* Active Committee Tasks */}
            <section className="lg:col-span-7 bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E2E8F0] dark:border-[#203959]">
                <div className="flex items-center gap-2">
                  <ClipboardList className="w-4 h-4 text-[#047857] dark:text-[#34D399]" aria-hidden="true" />
                  <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    المهام النشطة في اللجنة ({activeCommitteeTasks.length})
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {canCreateCommitteeTask && (
                    <button
                      type="button"
                      onClick={handleOpenCommitteeNewTask}
                      className="min-h-[36px] inline-flex items-center gap-1.5 px-3 rounded-lg bg-[#047857] text-white text-xs font-bold hover:bg-[#065F46] whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>مهمة جديدة للجنة</span>
                    </button>
                  )}
                  {onOpenActivityTask && toolMode !== 'media' && (
                    <button
                      type="button"
                      onClick={handleOpenMediaDesignRequest}
                      className="min-h-[36px] inline-flex items-center gap-1.5 px-3 rounded-lg border border-[#DDD6FE] dark:border-[#4C1D95] bg-[#F5F3FF] dark:bg-[#231942] text-[#6D28D9] dark:text-[#C4B5FD] text-xs font-semibold hover:bg-[#EDE9FE] dark:hover:bg-[#2E1F59] whitespace-nowrap"
                    >
                      <Palette className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>طلب تصميم من الإعلام</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onNavigate('tasks')}
                    className="text-xs font-semibold text-[#0369A1] dark:text-[#38BDF8] hover:underline whitespace-nowrap"
                  >
                    لوحة المهام الكاملة
                  </button>
                </div>
              </div>

              {activeCommitteeTasks.length === 0 ? (
                <div className="py-8 text-center text-xs text-[#475569] dark:text-[#94A3B8]">
                  لا توجد مهام قيد التنفيذ حالياً ضمن هذه اللجنة.
                </div>
              ) : (
                <div className="divide-y divide-[#E2E8F0] dark:divide-[#203959]">
                  {activeCommitteeTasks.map((task) => {
                    const isMine = isTaskParticipant(task, userUid);
                    const canAcceptNow = task.status === 'pending' && isMine;
                    const overdue = isTaskOverdue(task.dueDate, task.status);
                    const hasCapability =
                      Boolean(task.grantedCapability) && task.grantedCapability !== 'none';

                    return (
                      <article
                        key={task.id}
                        className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#475569] dark:text-[#94A3B8]">
                            <span
                              className={`font-semibold ${
                                task.status === 'submitted_review'
                                  ? 'text-[#7C3AED] dark:text-[#C4B5FD]'
                                  : task.status === 'in_progress'
                                    ? 'text-[#0284C7] dark:text-[#38BDF8]'
                                    : 'text-[#B45309] dark:text-[#FBBF24]'
                              }`}
                            >
                              {task.status === 'submitted_review'
                                ? 'بانتظار الاعتماد'
                                : task.status === 'in_progress'
                                  ? 'قيد التنفيذ'
                                  : 'بانتظار الاستلام'}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>
                              المكلف:{' '}
                              <strong className="text-[#0F172A] dark:text-[#F1F5F9]">
                                {task.assigneeName}
                              </strong>
                              {isMine ? ' (أنت ضمن الفريق)' : ''}
                            </span>
                            {hasCapability && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-semibold text-[#047857] dark:text-[#34D399]">
                                  تخويل: {getTaskCapabilityLabel(task.grantedCapability)}
                                </span>
                              </>
                            )}
                            <span aria-hidden="true">·</span>
                            <span
                              className={`font-mono-tabular ${
                                overdue
                                  ? 'text-[#B91C1C] dark:text-[#FCA5A5] font-semibold'
                                  : ''
                              }`}
                            >
                              {overdue ? `متأخرة (${task.dueDate})` : task.dueDate}
                            </span>
                          </div>
                          <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                            {task.title}
                          </h3>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {canAcceptNow && (
                            <button
                              type="button"
                              disabled={acceptingTaskId === task.id}
                              onClick={() => void handleQuickAcceptTask(task)}
                              className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46] disabled:opacity-50 whitespace-nowrap"
                            >
                              <Play className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>
                                {acceptingTaskId === task.id ? 'جارٍ الاستلام...' : 'استلام وبدء'}
                              </span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onOpenTask(task.id)}
                            className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#0284C7] dark:hover:border-[#38BDF8] whitespace-nowrap"
                          >
                            فتح المهمة
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </div>

          {/* Upcoming Events & Initiatives + Task Forces */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E2E8F0] dark:border-[#203959]">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
                  <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    فعاليات ومبادرات اللجنة ({committeeEvents.length + committeeInitiatives.length})
                  </h2>
                </div>
                <div className="flex items-center gap-3 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => onNavigate('events')}
                    className="text-[#0369A1] dark:text-[#38BDF8] hover:underline whitespace-nowrap"
                  >
                    الفعاليات
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('initiatives')}
                    className="text-[#047857] dark:text-[#34D399] hover:underline whitespace-nowrap"
                  >
                    المبادرات
                  </button>
                </div>
              </div>

              {committeeEvents.length === 0 && committeeInitiatives.length === 0 ? (
                <div className="py-6 text-center text-xs text-[#475569] dark:text-[#94A3B8]">
                  لا توجد فعاليات أو مبادرات مفتوحة حالياً باسم هذه اللجنة.
                </div>
              ) : (
                <div className="divide-y divide-[#E2E8F0] dark:divide-[#203959]">
                  {committeeEvents.map((ev) => (
                    <div
                      key={ev.id}
                      className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="text-[11px] font-semibold text-[#0369A1] dark:text-[#38BDF8]">
                          فعالية · {ev.category} ·{' '}
                          <span className="font-mono-tabular">{ev.dateLabel}</span>
                        </div>
                        <div className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                          {ev.title}
                        </div>
                        <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                          {ev.location}
                          {ev.directorName ? ` · المسؤول: ${ev.directorName}` : ''}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onNavigate('events')}
                        className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#203959] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#0284C7] whitespace-nowrap"
                      >
                        عرض
                      </button>
                    </div>
                  ))}
                  {committeeInitiatives.map((ini) => (
                    <div
                      key={ini.id}
                      className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="text-[11px] font-semibold text-[#047857] dark:text-[#34D399] inline-flex items-center gap-1">
                          <BookOpen className="w-3 h-3" aria-hidden="true" />
                          <span>
                            مبادرة · {ini.category} ·{' '}
                            <span className="font-mono-tabular">{ini.dateLabel}</span>
                          </span>
                        </div>
                        <div className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                          {ini.title}
                        </div>
                        <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                          {ini.location}
                          {ini.directorName ? ` · المسؤول: ${ini.directorName}` : ''}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onNavigate('initiatives')}
                        className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#203959] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#047857] whitespace-nowrap"
                      >
                        عرض
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Active Task Forces in Committee */}
            <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-[#E2E8F0] dark:border-[#203959]">
                <Layers className="w-4 h-4 text-[#047857] dark:text-[#34D399]" aria-hidden="true" />
                <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  الفرق المؤقتة ومجموعات التنفيذ ({committeeTaskForces.length})
                </h2>
              </div>

              {committeeTaskForces.length === 0 ? (
                <div className="py-6 text-center text-xs text-[#475569] dark:text-[#94A3B8]">
                  لا توجد فرق تنفيذ مؤقتة نشطة ضمن اللجنة حالياً.
                </div>
              ) : (
                <div className="divide-y divide-[#E2E8F0] dark:divide-[#203959]">
                  {committeeTaskForces.map((tf) => (
                    <div key={tf.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                          {tf.title}
                        </h3>
                        <span className="text-[11px] font-semibold text-[#047857] dark:text-[#34D399]">
                          فريق نشط
                        </span>
                      </div>
                      <div className="text-xs text-[#475569] dark:text-[#CBD5E1]">
                        المنسق: <strong>{tf.coordinatorName}</strong>
                      </div>
                      {tf.membersSummary && (
                        <p className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                          {tf.membersSummary}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Member Roster & Contribution Standings */}
          <section className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E2E8F0] dark:border-[#203959] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
                <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  فريق اللجنة ومساهمات الأعضاء ({memberRosterRows.length})
                </h2>
              </div>
              <span className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                مرتب حسب المهام المعتمدة والمشاركة الميدانية
              </span>
            </div>

            {memberRosterRows.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#475569] dark:text-[#94A3B8]">
                لا يوجد أعضاء مسجلون في سجل هذه اللجنة حتى الآن.
              </div>
            ) : (
              <>
                <div className="hidden sm:block overflow-x-auto">
                  <table className="w-full text-right text-xs">
                    <thead>
                      <tr className="bg-[#F8FAFC] dark:bg-[#102238] text-[#475569] dark:text-[#CBD5E1] border-b border-[#E2E8F0] dark:border-[#203959]">
                        <th className="py-3 px-4 font-semibold">العضو</th>
                        <th className="py-3 px-4 font-semibold">الصفة / الدور</th>
                        <th className="py-3 px-4 font-semibold">القسم العلمي</th>
                        <th className="py-3 px-4 font-semibold">مهام منجزة</th>
                        <th className="py-3 px-4 font-semibold">مهام جارية</th>
                        <th className="py-3 px-4 font-semibold">أنشطة منسقة</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#203959]">
                      {memberRosterRows.map((row) => (
                        <tr key={row.uid} className="hover:bg-[#F8FAFC]/60 dark:hover:bg-[#13253E]/60">
                          <td className="py-3 px-4 font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                            {row.fullName}
                            {row.uid === userUid && (
                              <span className="mr-1.5 text-[11px] font-semibold text-[#0284C7] dark:text-[#38BDF8]">
                                (أنت)
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-[#334155] dark:text-[#CBD5E1]">
                            {row.committeePosition}
                          </td>
                          <td className="py-3 px-4 text-[#475569] dark:text-[#94A3B8]">
                            {row.department}
                          </td>
                          <td className="py-3 px-4 font-mono-tabular font-bold text-[#047857] dark:text-[#34D399]">
                            <span className="inline-flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                              {row.completedCount}
                            </span>
                          </td>
                          <td className="py-3 px-4 font-mono-tabular font-semibold text-[#0284C7] dark:text-[#38BDF8]">
                            {row.activeCount}
                          </td>
                          <td className="py-3 px-4 font-mono-tabular text-[#0F172A] dark:text-[#F1F5F9]">
                            {row.coordinatedCount}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="sm:hidden divide-y divide-[#E2E8F0] dark:divide-[#203959]">
                  {memberRosterRows.map((row) => (
                    <div key={row.uid} className="p-4 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                          {row.fullName}
                          {row.uid === userUid ? ' (أنت)' : ''}
                        </span>
                        <span className="font-semibold text-[#0369A1] dark:text-[#38BDF8]">
                          {row.committeePosition}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                        {row.department}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-mono-tabular pt-1">
                        <span className="font-bold text-[#047857] dark:text-[#34D399]">
                          منجزة: {row.completedCount}
                        </span>
                        <span className="text-[#0284C7] dark:text-[#38BDF8]">
                          جارية: {row.activeCount}
                        </span>
                        <span className="text-[#475569] dark:text-[#CBD5E1]">
                          أنشطة: {row.coordinatedCount}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </section>
        </>
      )}

      {selectedCommittee && (
        <>
          <CommitteeHandoverModal
            open={handoverOpen}
            committeeId={selectedCommittee.id}
            activeTermLabel={activeTermLabel}
            summary={handoverSummary}
            onClose={() => setHandoverOpen(false)}
          />
          <VolunteerRecordModal
            open={volunteerOpen}
            summary={volunteerSummary}
            onClose={() => setVolunteerOpen(false)}
          />
        </>
      )}
    </div>
  );
}
