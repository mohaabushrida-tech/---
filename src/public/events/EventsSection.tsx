/**
 * بوابة الطلبة العامة · الفعاليات المفتوحة
 * أبرز الصادرات: EventsSection
 */
import { BookOpen, Calendar, LayoutGrid, Megaphone, Plus, Search, SlidersHorizontal, Trophy, Wrench, X } from 'lucide-react';
import { Suspense, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { IT_COLLEGE_FOUR_DEPARTMENTS } from '../../data/itCollegeGuide';
import { useAssignableMembers } from '../../hooks/useAssignableMembers';
import {
  cancelEventRsvp,
  createAcademicEvent,
  deleteAcademicEvent,
  fetchEventGuestPassesForAttendance,
  fetchEventRsvpsForAttendance,
  fetchUserEventRsvpStatuses,
  markEventGuestPassSessionAttendance,
  markEventSessionAttendance,
  promoteWaitlistedGuestPass,
  promoteWaitlistedRsvp,
  submitEventRsvpOrRating,
  toggleEventAttendance,
  toggleEventGuestPassAttendance,
  updateAcademicEvent,
  updateAcademicEventStatus,
  updateEventPublicFeedbackHighlights,
  updateEventSessions,
  verifyMembershipCard,
} from '../../core/services/itsuService';
import type {
  AcademicEvent,
  ActivitySession,
  Committee,
  EventCategory,
  EventGuestPass,
  EventRsvp,
  CouncilTask,
  MediaStudioPrefill,
  MediaStudioTab,
  MemberDirectoryEntry,
  NewsDraftPrefill,
  RoleAssignment,
  TaskForce,
  TaskPrefill,
  UserProfile,
  UserRole,
} from '../../types/itsu';
import {
  buildSessionListWithLegacyFallback,
  canManageSpecificActivity,
  isSessionAttended,
} from '../../utils/activities/activityGovernance';
import { matchesArabicSearch } from '../../utils/portal/arabicSearch';
import { buildActivityShareUrl, extractCardCodeFromQrPayload } from '../../utils/media/cardVerification';
import { formatFirestoreUiError } from '../../utils/core/errorMessages';
import {
  isEventFull,
  type FeedbackModerationCandidate,
  type WaitlistEntryItem,
} from '../../utils/activities/eventEnhancements';
import { lazyWithRetry } from '../../utils/core/lazyWithRetry';
import { findMatchingEventGuestPass, findMatchingEventRsvp } from '../../utils/activities/qrAttendance';
import { canPublishEvent, getEffectiveScopedCommitteeId, hasMinRole } from '../../utils/rbac/rbac';
import { ActivityComparisonGuide } from './ActivityComparisonGuide';
import { LinkedActivityTasksPanel } from '../../workspace/tasks/LinkedActivityTasksPanel';
import { useConfirm } from '../../core/ui/ConfirmDialog';
import { ContextHelpButton } from '../../core/ui/ContextHelpButton';
import { ContextualWorkflowBar } from '../../core/ui/ContextualWorkflowBar';
import { EmptyState } from '../../core/ui/EmptyState';
import { EventCard } from './EventCard';
import { EventEditorModal } from './EventEditorModal';
import { EventRatingModal } from './EventRatingModal';
import { type QrScanOutcome } from '../../core/ui/QrAttendanceScanner';
import { SectionVisualBanner } from '../../core/ui/SectionVisualBanner';
import { useToast } from '../../core/ui/ToastProvider';

const EventAttendanceModal = lazyWithRetry(() =>
  import('./EventAttendanceModal').then((m) => ({ default: m.EventAttendanceModal }))
);
const EventGuestPassModal = lazyWithRetry(() =>
  import('./EventGuestPassModal').then((m) => ({ default: m.EventGuestPassModal }))
);
const TeamTaskDistributionModal = lazyWithRetry(() =>
  import('../../workspace/tasks/TeamTaskDistributionModal').then((m) => ({
    default: m.TeamTaskDistributionModal,
  }))
);

interface EventsSectionProps {
  events: AcademicEvent[];
  committees: Committee[];
  taskForces: TaskForce[];
  memberDirectory: MemberDirectoryEntry[];
  allUsers: UserProfile[];
  allRoles: RoleAssignment[];
  departments?: string[];
  userUid: string | null;
  userName: string | null;
  userRole: UserRole;
  userCommitteeId?: string;
  activeTermLabel?: string;
  rsvpEventIds: string[];
  qrGrantedEventIds?: string[];
  focusedEventId?: string;
  hasMoreEvents?: boolean;
  onLoadMoreEvents?: () => void;
  tasks?: CouncilTask[];
  onOpenTask?: (taskId: string) => void;
  onOpenActivityTask?: (prefill: TaskPrefill) => void;
  onOpenNewsDraft?: (prefill: NewsDraftPrefill) => void;
  onSelectMediaStudioTab?: (tab: MediaStudioTab, prefill?: MediaStudioPrefill) => void;
  onRequireAuth: () => void;
  onRsvpChanged: () => void;
}

const CATEGORIES: ('الكل' | EventCategory)[] = [
  'الكل',
  'ورشة تقنية',
  'ندوة أكاديمية',
  'مسابقة برمجية',
  'إعلان رسمي',
];

function getEventCategoryIcon(cat: 'الكل' | EventCategory) {
  switch (cat) {
    case 'ورشة تقنية':
      return Wrench;
    case 'ندوة أكاديمية':
      return BookOpen;
    case 'مسابقة برمجية':
      return Trophy;
    case 'إعلان رسمي':
      return Megaphone;
    default:
      return LayoutGrid;
  }
}

export function EventsSection({
  events,
  committees,
  taskForces,
  memberDirectory,
  allUsers,
  allRoles,
  departments,
  userUid,
  userName,
  userRole,
  userCommitteeId,
  activeTermLabel,
  rsvpEventIds,
  qrGrantedEventIds = [],
  focusedEventId,
  hasMoreEvents = false,
  onLoadMoreEvents,
  tasks = [],
  onOpenTask,
  onOpenActivityTask,
  onOpenNewsDraft,
  onSelectMediaStudioTab,
  onRequireAuth,
  onRsvpChanged,
}: EventsSectionProps) {
  const confirm = useConfirm();
  const toast = useToast();
  const [selectedCategory, setSelectedCategory] = useState<'الكل' | EventCategory>('الكل');
  const [searchQuery, setSearchQuery] = useState('');
  const [committeeFilter, setCommitteeFilter] = useState('all');
  const [termFilter, setTermFilter] = useState('all');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [optimisticJoinedIds, setOptimisticJoinedIds] = useState<string[]>([]);
  const [optimisticWaitlistIds, setOptimisticWaitlistIds] = useState<string[]>([]);
  const [userRsvpStatuses, setUserRsvpStatuses] = useState<Record<string, 'confirmed' | 'waitlisted'>>({});
  const [cancelledIds, setCancelledIds] = useState<string[]>([]);
  const [ratingTarget, setRatingTarget] = useState<AcademicEvent | null>(null);
  const [ratingValue, setRatingValue] = useState<number>(5);
  const [feedbackText, setFeedbackText] = useState<string>('');
  const [guestPassTarget, setGuestPassTarget] = useState<AcademicEvent | null>(null);
  const handledFocusRef = useRef<string | null>(null);

  const [attendanceTargetId, setAttendanceTargetId] = useState<string | null>(null);
  const [attendanceRsvps, setAttendanceRsvps] = useState<EventRsvp[]>([]);
  const [attendanceGuestPasses, setAttendanceGuestPasses] = useState<EventGuestPass[]>([]);
  const [attendanceLoading, setAttendanceLoading] = useState(false);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [promotingId, setPromotingId] = useState<string | null>(null);
  const [moderatingFeedbackId, setModeratingFeedbackId] = useState<string | null>(null);

  const [showEventModal, setShowEventModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState<AcademicEvent | null>(null);
  const [distributeTargetEvent, setDistributeTargetEvent] = useState<AcademicEvent | null>(null);

  const resolvedDepartments = useMemo(
    () =>
      departments && departments.length > 0
        ? departments
        : IT_COLLEGE_FOUR_DEPARTMENTS.map((d) => d.name),
    [departments]
  );

  const scopedCommitteeId = getEffectiveScopedCommitteeId(userRole, userCommitteeId);

  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newCommitteeId, setNewCommitteeId] = useState(
    scopedCommitteeId ?? committees[0]?.id ?? 'technical'
  );
  const [newCategory, setNewCategory] = useState<EventCategory>('ورشة تقنية');
  const [newDateLabel, setNewDateLabel] = useState('');
  const [newLocation, setNewLocation] = useState('');
  const [newCapacity, setNewCapacity] = useState('80');
  const [newTermLabel, setNewTermLabel] = useState(activeTermLabel ?? '');
  const [newStatus, setNewStatus] = useState<AcademicEvent['status']>('upcoming');
  const [newSessions, setNewSessions] = useState<ActivitySession[]>([]);
  const [newDirectorUid, setNewDirectorUid] = useState('');
  const [newOrganizerUids, setNewOrganizerUids] = useState<string[]>([]);
  const [newTaskForceId, setNewTaskForceId] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const canManageEvents = canPublishEvent(userRole);
  const canDeleteEvents = hasMinRole(userRole, 'executive');

  const canManageSpecificEvent = (evt: AcademicEvent) =>
    canManageSpecificActivity({
      uid: userUid ?? undefined,
      role: userRole,
      userCommitteeId: scopedCommitteeId ?? userCommitteeId,
      activity: evt,
      taskForces,
    });

  const { teamCandidates, assignableMembers: assignableTeamMembers } = useAssignableMembers({
    committees,
    memberDirectory,
    allUsers,
    allRoles,
  });

  const attendanceTarget = useMemo(
    () => (attendanceTargetId ? events.find((e) => e.id === attendanceTargetId) ?? null : null),
    [events, attendanceTargetId]
  );

  useEffect(() => {
    if (!focusedEventId || handledFocusRef.current === focusedEventId || events.length === 0) {
      return;
    }
    const target = events.find((e) => e.id === focusedEventId);
    if (!target) return;
    handledFocusRef.current = focusedEventId;
    setSelectedCategory('الكل');
    setCommitteeFilter('all');
    setTermFilter('all');
    setSearchQuery('');
    requestAnimationFrame(() => {
      document
        .getElementById(`event-card-${focusedEventId}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }, [focusedEventId, events]);

  useEffect(() => {
    if (scopedCommitteeId) {
      setNewCommitteeId(scopedCommitteeId);
      return;
    }
    if (
      !editingEvent &&
      committees.length > 0 &&
      !committees.some((c) => c.id === newCommitteeId)
    ) {
      setNewCommitteeId(committees[0].id);
    }
  }, [committees, editingEvent, newCommitteeId, scopedCommitteeId]);

  useEffect(() => {
    if (!userUid || rsvpEventIds.length === 0) {
      setUserRsvpStatuses({});
      return;
    }
    let active = true;
    void fetchUserEventRsvpStatuses(userUid, rsvpEventIds).then((map) => {
      if (active) setUserRsvpStatuses(map);
    });
    return () => {
      active = false;
    };
  }, [userUid, rsvpEventIds]);

  const availableTerms = useMemo(() => {
    const set = new Set<string>();
    if (activeTermLabel?.trim()) set.add(activeTermLabel.trim());
    for (const evt of events) {
      if (evt.termLabel?.trim()) set.add(evt.termLabel.trim());
    }
    return Array.from(set);
  }, [events, activeTermLabel]);

  const filteredEvents = useMemo(() => {
    return events.filter((e) => {
      const matchCat = selectedCategory === 'الكل' || e.category === selectedCategory;
      const matchComm = committeeFilter === 'all' || e.committeeId === committeeFilter;
      const matchTerm = termFilter === 'all' || (e.termLabel ?? '') === termFilter;
      const matchQuery = matchesArabicSearch(
        [e.title, e.description, e.location, e.committeeName, e.directorName],
        searchQuery
      );
      return matchCat && matchComm && matchTerm && matchQuery;
    });
  }, [events, selectedCategory, committeeFilter, termFilter, searchQuery]);

  const openCreateModal = () => {
    setEditingEvent(null);
    setNewTitle('');
    setNewDesc('');
    setNewCommitteeId(scopedCommitteeId ?? committees[0]?.id ?? 'technical');
    setNewCategory('ورشة تقنية');
    setNewDateLabel('');
    setNewLocation('');
    setNewCapacity('80');
    setNewTermLabel(activeTermLabel ?? '');
    setNewStatus('upcoming');
    setNewSessions([]);
    setNewDirectorUid('');
    setNewOrganizerUids([]);
    setNewTaskForceId('');
    setFormError(null);
    setShowEventModal(true);
  };

  const openEditModal = (evt: AcademicEvent) => {
    setEditingEvent(evt);
    setNewTitle(evt.title);
    setNewDesc(evt.description);
    setNewCommitteeId(evt.committeeId);
    setNewCategory(evt.category);
    setNewDateLabel(evt.dateLabel);
    setNewLocation(evt.location);
    setNewCapacity(String(evt.capacity));
    setNewTermLabel(evt.termLabel ?? activeTermLabel ?? '');
    setNewStatus(evt.status);
    setNewSessions(buildSessionListWithLegacyFallback(evt.sessions));
    setNewDirectorUid(evt.directorUid ?? '');
    setNewOrganizerUids(evt.organizerUids ?? []);
    setNewTaskForceId(evt.taskForceId ?? '');
    setFormError(null);
    setShowEventModal(true);
  };

  const handleRsvp = async (evt: AcademicEvent) => {
    setErrorMessage(null);
    if (!userUid) {
      onRequireAuth();
      return;
    }
    const isAlreadyJoined =
      (rsvpEventIds.includes(evt.id) ||
        optimisticJoinedIds.includes(evt.id) ||
        optimisticWaitlistIds.includes(evt.id)) &&
      !cancelledIds.includes(evt.id);
    if (isAlreadyJoined) return;

    const full = isEventFull(evt);
    setSubmitting(true);
    try {
      const res = await submitEventRsvpOrRating({
        eventId: evt.id,
        uid: userUid,
        studentName: userName || 'طالب مسجل',
        currentAttendeesCount: evt.attendeesCount,
        allowWaitlist: true,
      });
      setCancelledIds((prev) => prev.filter((id) => id !== evt.id));
      if (res.rsvpStatus === 'waitlisted') {
        setOptimisticWaitlistIds((prev) => Array.from(new Set([...prev, evt.id])));
        setUserRsvpStatuses((prev) => ({ ...prev, [evt.id]: 'waitlisted' }));
        const waitMsg = `تمت إضافتك إلى قائمة الانتظار لفعالية «${evt.title}».`;
        setStatusMessage(waitMsg);
        toast.info(waitMsg);
      } else {
        setOptimisticJoinedIds((prev) => Array.from(new Set([...prev, evt.id])));
        setUserRsvpStatuses((prev) => ({ ...prev, [evt.id]: 'confirmed' }));
        const okMsg = `تم تأكيد تسجيلك في «${evt.title}».`;
        setStatusMessage(okMsg);
        toast.success(okMsg);
      }
      onRsvpChanged();
    } catch (err) {
      const errMsg = formatFirestoreUiError(
        err,
        full ? 'تعذر الانضمام لقائمة الانتظار.' : 'تعذر تسجيل حضورك في الفعالية.'
      );
      setErrorMessage(errMsg);
      toast.error(errMsg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelRsvp = async (evt: AcademicEvent) => {
    if (!userUid) return;
    setErrorMessage(null);
    const currentStatus =
      userRsvpStatuses[evt.id] ?? (optimisticWaitlistIds.includes(evt.id) ? 'waitlisted' : 'confirmed');
    const confirmed = await confirm({
      title: currentStatus === 'waitlisted' ? 'تأكيد مغادرة قائمة الانتظار' : 'تأكيد إلغاء التسجيل',
      message:
        currentStatus === 'waitlisted'
          ? `هل تريد إزالة اسمك من قائمة الانتظار لفعالية «${evt.title}»؟`
          : `هل تريد إلغاء تسجيل حضورك في فعالية «${evt.title}» لإتاحة المقعد لطالب آخر؟`,
      confirmLabel: currentStatus === 'waitlisted' ? 'مغادرة الانتظار' : 'إلغاء التسجيل',
      tone: 'danger',
    });
    if (!confirmed) return;

    setSubmitting(true);
    try {
      const prevStatus = await cancelEventRsvp(evt.id, userUid);
      setOptimisticJoinedIds((prev) => prev.filter((id) => id !== evt.id));
      setOptimisticWaitlistIds((prev) => prev.filter((id) => id !== evt.id));
      setUserRsvpStatuses((prev) => {
        const next = { ...prev };
        delete next[evt.id];
        return next;
      });
      setCancelledIds((prev) => Array.from(new Set([...prev, evt.id])));
      onRsvpChanged();
      setStatusMessage(
        prevStatus === 'waitlisted'
          ? `تمت إزالة اسمك من قائمة الانتظار في «${evt.title}».`
          : `تم إلغاء تسجيلك في «${evt.title}» وتحرير المقعد بنجاح.`
      );
    } catch (err) {
      setErrorMessage(formatFirestoreUiError(err, 'تعذر إلغاء التسجيل.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleShareEvent = async (evt: AcademicEvent) => {
    const shareUrl = buildActivityShareUrl({
      currentHref: typeof window !== 'undefined' ? window.location.href : undefined,
      section: 'events',
      itemParam: 'eventId',
      itemId: evt.id,
    });
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success('تم نسخ رابط الفعالية المباشر', evt.title);
    } catch {
      toast.info('رابط مشاركة الفعالية', shareUrl);
    }
  };

  const openAttendanceModal = async (evt: AcademicEvent) => {
    setAttendanceTargetId(evt.id);
    const sessions = buildSessionListWithLegacyFallback(evt.sessions);
    setSelectedSessionId(sessions[0]?.id ?? null);
    setAttendanceLoading(true);
    setErrorMessage(null);
    try {
      const [rsvpList, passList] = await Promise.all([
        fetchEventRsvpsForAttendance(evt.id),
        fetchEventGuestPassesForAttendance(evt.id).catch(() => [] as EventGuestPass[]),
      ]);
      setAttendanceRsvps(rsvpList);
      setAttendanceGuestPasses(passList);
    } catch (err) {
      setErrorMessage(formatFirestoreUiError(err, 'تعذر جلب كشف المسجلين.'));
    } finally {
      setAttendanceLoading(false);
    }
  };

  const handleAddInlineSession = async (
    eventId: string,
    title: string,
    dateLabel?: string
  ) => {
    const evt = events.find((e) => e.id === eventId);
    if (!evt) return;
    const current = buildSessionListWithLegacyFallback(evt.sessions);
    const newSess: ActivitySession = {
      id: `sess_${Date.now()}`,
      title,
      ...(dateLabel ? { dateLabel } : {}),
      createdAt: new Date().toISOString(),
    };
    const updated = [...current, newSess];
    await updateEventSessions(eventId, updated);
    setSelectedSessionId(newSess.id);
    toast.success(`تمت إضافة الجلسة «${title}» للتحضير.`);
  };

  const handleToggleAttendance = async (rsvp: EventRsvp, sessionId?: string) => {
    if (!attendanceTarget) return;
    const nextAttended = !isSessionAttended(rsvp, sessionId);
    try {
      if (sessionId && userUid) {
        const nextMap = await markEventSessionAttendance({
          eventId: attendanceTarget.id,
          rsvpUid: rsvp.uid,
          sessionId,
          attended: nextAttended,
          markedByUid: userUid,
          currentAttendanceBySession: rsvp.attendanceBySession,
        });
        const anyAttended = Object.values(nextMap).some((v) => v?.attended === true);
        setAttendanceRsvps((prev) =>
          prev.map((item) =>
            item.uid === rsvp.uid
              ? { ...item, attendanceBySession: nextMap, attended: anyAttended }
              : item
          )
        );
      } else {
        await toggleEventAttendance(attendanceTarget.id, rsvp.uid, nextAttended);
        setAttendanceRsvps((prev) =>
          prev.map((item) =>
            item.uid === rsvp.uid ? { ...item, attended: nextAttended } : item
          )
        );
      }
    } catch (err) {
      setErrorMessage(formatFirestoreUiError(err, 'تعذر تحديث حالة الحضور.'));
    }
  };

  const handleToggleGuestPassAttendance = async (
    pass: EventGuestPass,
    sessionId?: string
  ) => {
    const nextAttended = !isSessionAttended(pass, sessionId);
    try {
      if (sessionId && userUid) {
        const nextMap = await markEventGuestPassSessionAttendance({
          passId: pass.id,
          sessionId,
          attended: nextAttended,
          markedByUid: userUid,
          currentAttendanceBySession: pass.attendanceBySession,
        });
        const anyAttended = Object.values(nextMap).some((v) => v?.attended === true);
        setAttendanceGuestPasses((prev) =>
          prev.map((item) =>
            item.id === pass.id
              ? { ...item, attendanceBySession: nextMap, attended: anyAttended }
              : item
          )
        );
      } else {
        await toggleEventGuestPassAttendance(pass.id, nextAttended);
        setAttendanceGuestPasses((prev) =>
          prev.map((item) =>
            item.id === pass.id ? { ...item, attended: nextAttended } : item
          )
        );
      }
    } catch (err) {
      setErrorMessage(formatFirestoreUiError(err, 'تعذر تحديث حضور تصريح رقم القيد.'));
    }
  };

  const handlePromoteWaitlistEntry = async (entry: WaitlistEntryItem) => {
    if (!attendanceTarget) return;
    setPromotingId(entry.id);
    setErrorMessage(null);
    try {
      if (entry.kind === 'rsvp') {
        const res = await promoteWaitlistedRsvp(attendanceTarget.id, entry.id);
        setAttendanceRsvps((prev) =>
          prev.map((item) =>
            item.uid === entry.id
              ? { ...item, rsvpStatus: 'confirmed', promotedAt: res.promotedAt }
              : item
          )
        );
      } else {
        const res = await promoteWaitlistedGuestPass(attendanceTarget.id, entry.id);
        setAttendanceGuestPasses((prev) =>
          prev.map((item) =>
            item.id === entry.id
              ? { ...item, status: 'active', promotedAt: res.promotedAt }
              : item
          )
        );
      }
      toast.success(`تمت ترقية «${entry.name}» إلى مقعد مؤكد بنجاح.`);
    } catch (err) {
      const msg = formatFirestoreUiError(err, 'تعذر ترقية الطلب من قائمة الانتظار.');
      setErrorMessage(msg);
      toast.error(msg);
    } finally {
      setPromotingId(null);
    }
  };

  const handleToggleFeedbackHighlight = async (candidate: FeedbackModerationCandidate) => {
    if (!attendanceTarget) return;
    setModeratingFeedbackId(candidate.id);
    setErrorMessage(null);
    try {
      const current = attendanceTarget.publicFeedbackHighlights ?? [];
      const next = candidate.isPublished
        ? current.filter((h) => h.id !== candidate.id)
        : [
            {
              id: candidate.id,
              rating: candidate.rating,
              comment: candidate.sanitizedComment,
              createdAt: candidate.createdAt,
            },
            ...current.filter((h) => h.id !== candidate.id),
          ].slice(0, 6);
      await updateEventPublicFeedbackHighlights(attendanceTarget.id, next);
      toast.success(
        candidate.isPublished
          ? 'تم إخفاء المقتطف من العرض العام.'
          : 'تم اعتماد ونشر المقتطف للزوار (دون إظهار الاسم).'
      );
    } catch (err) {
      const msg = formatFirestoreUiError(err, 'تعذر تحديث مقتطفات التقييم العامة.');
      setErrorMessage(msg);
      toast.error(msg);
    } finally {
      setModeratingFeedbackId(null);
    }
  };

  const handleQrAttendanceScan = async (rawPayload: string): Promise<QrScanOutcome> => {
    if (!attendanceTarget) {
      return { ok: false, message: 'لم يتم تحديد فعالية مفتوحة للتحضير.' };
    }

    const validSessions = buildSessionListWithLegacyFallback(attendanceTarget.sessions);
    const activeSessionId =
      selectedSessionId && validSessions.some((s) => s.id === selectedSessionId)
        ? selectedSessionId
        : validSessions[0]?.id;

    // 1. Check Event Guest Passes first (ITSU-EVT:... / EVT-... / matching studentId)
    const guestMatch = findMatchingEventGuestPass({
      rawPayload,
      passes: attendanceGuestPasses,
      sessionId: activeSessionId,
    });
    if (guestMatch.status === 'already_attended') {
      return {
        ok: true,
        duplicate: true,
        message: `تم تسجيل حضور «${guestMatch.pass.studentName}» مسبقاً في هذه الجلسة.`,
      };
    }
    if (guestMatch.status === 'matched') {
      try {
        if (activeSessionId && userUid) {
          const nextMap = await markEventGuestPassSessionAttendance({
            passId: guestMatch.pass.id,
            sessionId: activeSessionId,
            attended: true,
            markedByUid: userUid,
            currentAttendanceBySession: guestMatch.pass.attendanceBySession,
          });
          setAttendanceGuestPasses((prev) =>
            prev.map((item) =>
              item.id === guestMatch.pass.id
                ? { ...item, attendanceBySession: nextMap, attended: true }
                : item
            )
          );
        } else {
          await toggleEventGuestPassAttendance(guestMatch.pass.id, true);
          setAttendanceGuestPasses((prev) =>
            prev.map((item) =>
              item.id === guestMatch.pass.id ? { ...item, attended: true } : item
            )
          );
        }
        toast.success(`تم تحضير «${guestMatch.pass.studentName}» بالمسح الضوئي.`);
        return {
          ok: true,
          message: `تم تأكيد حضور «${guestMatch.pass.studentName}» (${guestMatch.pass.studentId}) بنجاح.`,
        };
      } catch (err) {
        return {
          ok: false,
          message: formatFirestoreUiError(err, 'تعذر حفظ حالة حضور التصريح.'),
        };
      }
    }

    // 2. Fallback to Member Card Verification + Registered RSVPs
    let cardVerification = null;
    const extractedCode = extractCardCodeFromQrPayload(rawPayload);
    if (extractedCode.length >= 4) {
      try {
        cardVerification = await verifyMembershipCard(extractedCode);
      } catch {
        cardVerification = null;
      }
    }

    const match = findMatchingEventRsvp({
      rawPayload,
      rsvps: attendanceRsvps,
      cardVerification,
      sessionId: activeSessionId,
    });

    if (match.status === 'invalid') {
      return { ok: false, message: 'صيغة الرمز غير واضحة؛ جرّب توجيه الكاميرا نحو رمز QR أو أدخل الكود كاملاً.' };
    }
    if (match.status === 'card_inactive') {
      return {
        ok: false,
        message: `البطاقة باسم «${match.holderName}» غير مفعّلة حالياً (${match.cardStatus}).`,
      };
    }
    if (match.status === 'not_registered') {
      return {
        ok: false,
        message: match.holderName
          ? `تم التعرف على «${match.holderName}»، لكنه غير مسجل في قائمة هذه الفعالية.`
          : 'لم يُعثر على مشارك مسجل في هذه الفعالية مطابق لهذا الرمز.',
      };
    }
    if (match.status === 'already_attended') {
      return {
        ok: true,
        duplicate: true,
        message: `تم تسجيل حضور «${match.holderLabel}» مسبقاً في هذه الجلسة.`,
      };
    }

    try {
      if (activeSessionId && userUid) {
        const nextMap = await markEventSessionAttendance({
          eventId: attendanceTarget.id,
          rsvpUid: match.rsvp.uid,
          sessionId: activeSessionId,
          attended: true,
          markedByUid: userUid,
          currentAttendanceBySession: match.rsvp.attendanceBySession,
        });
        setAttendanceRsvps((prev) =>
          prev.map((item) =>
            item.uid === match.rsvp.uid
              ? { ...item, attendanceBySession: nextMap, attended: true }
              : item
          )
        );
      } else {
        await toggleEventAttendance(attendanceTarget.id, match.rsvp.uid, true);
        setAttendanceRsvps((prev) =>
          prev.map((item) =>
            item.uid === match.rsvp.uid ? { ...item, attended: true } : item
          )
        );
      }
      toast.success(`تم تحضير «${match.holderLabel}» بالمسح الضوئي.`);
      return {
        ok: true,
        message: `تم تأكيد حضور «${match.holderLabel}» بنجاح.`,
      };
    } catch (err) {
      return {
        ok: false,
        message: formatFirestoreUiError(err, 'تعذر حفظ حالة الحضور.'),
      };
    }
  };

  const handleRatingSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!ratingTarget) return;
    setErrorMessage(null);
    if (!userUid) {
      onRequireAuth();
      return;
    }

    setSubmitting(true);
    try {
      await submitEventRsvpOrRating({
        eventId: ratingTarget.id,
        uid: userUid,
        studentName: userName || 'طالب مسجل',
        currentAttendeesCount: ratingTarget.attendeesCount,
        rating: ratingValue,
        feedback: feedbackText.trim(),
      });
      setOptimisticJoinedIds((prev) => Array.from(new Set([...prev, ratingTarget.id])));
      onRsvpChanged();
      const msg = `شكراً لك، تم تسجيل تقييمك لفعالية «${ratingTarget.title}».`;
      setStatusMessage(msg);
      toast.success(msg);
      setRatingTarget(null);
      setRatingValue(5);
      setFeedbackText('');
    } catch (err) {
      const errMsg = formatFirestoreUiError(err, 'تعذر إرسال التقييم.');
      setErrorMessage(errMsg);
      toast.error(errMsg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveEvent = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!userUid) {
      onRequireAuth();
      return;
    }
    if (
      newTitle.trim().length < 3 ||
      newDesc.trim().length < 10 ||
      !newDateLabel.trim() ||
      !newLocation.trim()
    ) {
      setFormError('يرجى تعبئة جميع الحقول المطلوبة بشكل صحيح (الوصف 10 أحرف على الأقل).');
      return;
    }
    const cap = Number(newCapacity);
    if (!Number.isFinite(cap) || cap < 1 || cap > 5000) {
      setFormError('السعة الاستيعابية يجب أن تكون بين 1 و 5000.');
      return;
    }
    const confirmed = await confirm({
      title: editingEvent ? 'تأكيد تعديل الفعالية' : 'تأكيد نشر فعالية جديدة',
      message: editingEvent
        ? `هل تريد حفظ التعديلات على فعالية «${newTitle.trim()}»؟`
        : `هل تريد نشر فعالية «${newTitle.trim()}» وإتاحتها في جدول الأنشطة الأكاديمية؟`,
      confirmLabel: editingEvent ? 'حفظ التعديلات' : 'حفظ ونشر',
    });
    if (!confirmed) return;

    const effectiveCommitteeId = scopedCommitteeId ?? newCommitteeId;
    const committee = committees.find((c) => c.id === effectiveCommitteeId);
    const selectedDirector = teamCandidates.find((c) => c.uid === newDirectorUid);
    const cleanDirectorName = selectedDirector ? selectedDirector.label.split(' (')[0] : '';
    const selectedOrgNames = newOrganizerUids
      .map((uid) => teamCandidates.find((c) => c.uid === uid)?.label.split(' (')[0] ?? '')
      .filter(Boolean);
    const selectedTf = taskForces.find((tf) => tf.id === newTaskForceId);

    setSubmitting(true);
    try {
      if (editingEvent) {
        await updateAcademicEvent({
          id: editingEvent.id,
          title: newTitle.trim(),
          description: newDesc.trim(),
          committeeId: effectiveCommitteeId,
          committeeName: committee?.name ?? editingEvent.committeeName,
          category: newCategory,
          dateLabel: newDateLabel.trim(),
          location: newLocation.trim(),
          capacity: cap,
          termLabel: newTermLabel.trim() || activeTermLabel,
          sessions: newSessions,
          directorUid: newDirectorUid,
          directorName: cleanDirectorName,
          organizerUids: newOrganizerUids,
          organizerNames: selectedOrgNames,
          taskForceId: newTaskForceId,
          taskForceName: selectedTf?.title ?? '',
          status: newStatus,
        });
        setStatusMessage(`تم تحديث فعالية «${newTitle.trim()}» بنجاح.`);
      } else {
        await createAcademicEvent({
          title: newTitle.trim(),
          description: newDesc.trim(),
          committeeId: effectiveCommitteeId,
          committeeName: committee?.name ?? 'اللجنة التقنية والتحول الرقمي',
          category: newCategory,
          dateLabel: newDateLabel.trim(),
          location: newLocation.trim(),
          capacity: cap,
          termLabel: newTermLabel.trim() || activeTermLabel,
          sessions: newSessions,
          directorUid: newDirectorUid || undefined,
          directorName: cleanDirectorName || undefined,
          organizerUids: newOrganizerUids,
          organizerNames: selectedOrgNames,
          taskForceId: newTaskForceId || undefined,
          taskForceName: selectedTf?.title || undefined,
          authorUid: userUid,
        });
        setStatusMessage('تم نشر النشاط الأكاديمي الجديد في المنصة.');
      }
      setShowEventModal(false);
      setEditingEvent(null);
      setNewTitle('');
      setNewDesc('');
      setNewDateLabel('');
      setNewLocation('');
      setNewSessions([]);
      setNewDirectorUid('');
      setNewOrganizerUids([]);
      setNewTaskForceId('');
    } catch (err) {
      setFormError(formatFirestoreUiError(err, 'تعذر حفظ بيانات الفعالية.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickStatusUpdate = async (
    evt: AcademicEvent,
    nextStatus: AcademicEvent['status']
  ) => {
    setErrorMessage(null);
    const labelMap: Record<AcademicEvent['status'], string> = {
      upcoming: 'قادمة',
      ongoing: 'جارية الآن',
      completed: 'مكتملة',
    };
    try {
      await updateAcademicEventStatus(evt.id, nextStatus);
      const msg = `تم تحديث حالة «${evt.title}» إلى «${labelMap[nextStatus]}».`;
      setStatusMessage(msg);
      toast.success(msg);
    } catch (err) {
      const errMsg = formatFirestoreUiError(err, 'تعذر تحديث حالة الفعالية.');
      setErrorMessage(errMsg);
      toast.error(errMsg);
    }
  };

  const handleDeleteEvent = async (evt: AcademicEvent) => {
    setErrorMessage(null);
    const confirmed = await confirm({
      title: 'تأكيد حذف الفعالية',
      message: `سيتم حذف فعالية «${evt.title}» نهائياً من السجل. هل تريد المتابعة؟`,
      confirmLabel: 'حذف الفعالية',
      tone: 'danger',
    });
    if (!confirmed) return;
    try {
      await deleteAcademicEvent(evt.id);
      setStatusMessage(`تم حذف فعالية «${evt.title}» بنجاح.`);
    } catch (err) {
      setErrorMessage(formatFirestoreUiError(err, 'تعذر حذف الفعالية.'));
    }
  };

  return (
    <div className="space-y-8">
      <SectionVisualBanner
        section="events"
        icon={Calendar}
        rightSlot={
          <div className="flex items-center gap-2 shrink-0">
            <ContextHelpButton
              title="الفعاليات والأنشطة"
              summary="إدارة جدول الورش والندوات والمسابقات مع الحجز المسبق ومسح الحضور بـ QR وإصدار الشهادات."
              steps={[
                'صفّ الفعاليات حسب التصنيف للوصول للنشاط المطلوب.',
                'استخدم أزرار «إنشاء مهمة» أو «الشهادات والتغطية» لنقل البيانات تلقائياً.',
                'بعد انتهاء الفعالية، انشر تقرير الإنجاز ليظهر في حصاد الفصل.',
              ]}
            />
            {canManageEvents && (
              <button
                type="button"
                onClick={openCreateModal}
                className="min-h-[42px] inline-flex items-center gap-2 px-5 py-2 rounded-lg itsu-btn-soft-theme text-xs sm:text-sm font-bold whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4 text-[#047857]" aria-hidden="true" />
                <span>نشر فعالية جديدة</span>
              </button>
            )}
          </div>
        }
      />

      {canManageEvents && (onOpenActivityTask || onSelectMediaStudioTab || onOpenNewsDraft) && (
        <ContextualWorkflowBar
          stageLabel="دورة حياة الفعالية"
          summary="انتقل مباشرة من تخطيط الفعالية إلى توزيع المهام أو طلب الشهادات والتغطية أو نشر تقرير الإنجاز."
          steps={[
            ...(onOpenActivityTask
              ? [
                  {
                    id: 'ev-task',
                    label: 'إنشاء مهمة تنظيمية',
                    onClick: () =>
                      onOpenActivityTask({
                        title: 'تجهيز وتنفيذ فعالية طلابية',
                        committeeId: scopedCommitteeId ?? userCommitteeId,
                      }),
                  },
                ]
              : []),
            ...(onSelectMediaStudioTab
              ? [
                  {
                    id: 'ev-cert',
                    label: 'تغطية وشهادات الإعلام',
                    onClick: () => onSelectMediaStudioTab('certificates'),
                  },
                ]
              : []),
            ...(onOpenNewsDraft
              ? [
                  {
                    id: 'ev-report',
                    label: 'نشر تقرير إنجاز',
                    onClick: () =>
                      onOpenNewsDraft({
                        title: 'تقرير إنجاز فعالية طلابية',
                        summary: 'ملخص أبرز مخرجات الفعالية ومشاركة الطلبة.',
                        body: 'تم تنفيذ الفعالية بمشاركة متميزة من طلبة كلية تقنية المعلومات.',
                        category: 'تقرير إنجاز',
                      }),
                    primary: true,
                  },
                ]
              : []),
          ]}
        />
      )}

      <ActivityComparisonGuide currentKind="event" />

      <div className="itsu-panel-tinted border rounded-xl p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {CATEGORIES.map((cat) => {
              const Icon = getEventCategoryIcon(cat);
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-[13px] font-semibold border transition-all whitespace-nowrap ${
                    active
                      ? 'itsu-btn-growth-gradient text-white border-transparent'
                      : 'itsu-btn-surface-tint'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{cat}</span>
                </button>
              );
            })}
          </div>

          <div className="text-xs font-mono-tabular text-[#334155] dark:text-[#CBD5E1] font-semibold">
            عدد الفعاليات: {filteredEvents.length}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-[#475569] dark:text-[#94A3B8] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث بالعنوان أو المكان أو اللجنة..."
              aria-label="بحث في الفعاليات"
              className="w-full min-h-[42px] rounded-lg border border-[#C8DFEF] dark:border-[#244166] bg-white/85 dark:bg-[#102238] pr-9 pl-3 py-2 text-xs text-[#0F172A] dark:text-[#F1F5F9] focus:bg-white dark:focus:bg-[#132944] focus:border-[#0284C7] dark:focus:border-[#38BDF8] focus:outline-2 focus:outline-[#0284C7]/20"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowAdvancedFilters((prev) => !prev)}
            className={`min-h-[42px] inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg border text-xs font-semibold transition-all whitespace-nowrap ${
              showAdvancedFilters || committeeFilter !== 'all' || termFilter !== 'all'
                ? 'itsu-btn-soft-theme border-[#0284C7] dark:border-[#38BDF8] text-[#0369A1] dark:text-[#7DD3FC]'
                : 'itsu-btn-surface-tint'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
            <span>خيارات التصفية</span>
            {(committeeFilter !== 'all' || termFilter !== 'all') && (
              <span className="px-1.5 py-0.5 rounded bg-[#0284C7] text-white text-[10px] font-mono-tabular">
                {(committeeFilter !== 'all' ? 1 : 0) + (termFilter !== 'all' ? 1 : 0)}
              </span>
            )}
          </button>
        </div>

        {showAdvancedFilters && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#E2E8F0] dark:border-[#203959]">
            <select
              aria-label="تصفية حسب اللجنة"
              value={committeeFilter}
              onChange={(e) => setCommitteeFilter(e.target.value)}
              className="rounded-lg border border-[#CBD5E1] dark:border-[#244166] bg-[#F8FAFC] dark:bg-[#102238] px-3 py-2 text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9]"
            >
              <option value="all">جميع اللجان المنظمة</option>
              {committees.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              aria-label="تصفية حسب الفصل الدراسي"
              value={termFilter}
              onChange={(e) => setTermFilter(e.target.value)}
              className="rounded-lg border border-[#CBD5E1] dark:border-[#244166] bg-[#F8FAFC] dark:bg-[#102238] px-3 py-2 text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9]"
            >
              <option value="all">جميع الفصول / الدورات</option>
              {availableTerms.map((term) => (
                <option key={term} value={term}>
                  {term}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="p-3.5 rounded-lg bg-[#FEF2F2] dark:bg-[#3A1219] border border-[#FECACA] dark:border-[#7F1D1D] text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5] flex items-center justify-between"
        >
          <span>{errorMessage}</span>
          <button type="button" onClick={() => setErrorMessage(null)} aria-label="إغلاق التنبيه">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {statusMessage && (
        <div
          role="status"
          className="p-3.5 rounded-lg bg-[#ECFDF5] dark:bg-[#0A2E26] border border-[#A7F3D0] dark:border-[#1A5247] text-xs font-medium text-[#047857] dark:text-[#6EE7B7] flex items-center justify-between"
        >
          <span>{statusMessage}</span>
          <button type="button" onClick={() => setStatusMessage(null)} aria-label="إغلاق الرسالة">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {filteredEvents.length === 0 ? (
        <EmptyState
          icon={Calendar}
          illustration="events"
          title="لا توجد فعاليات مطابقة حالياً"
          description="جرّب اختيار «الكل» أو مسح كلمات البحث، كما يمكنك التسجيل في الدورات عبر قسم المبادرات."
          actionLabel="إعادة ضبط التصفية"
          onAction={() => {
            setSelectedCategory('الكل');
            setCommitteeFilter('all');
            setTermFilter('all');
            setSearchQuery('');
          }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredEvents.map((evt) => {
            const isCancelled = cancelledIds.includes(evt.id);
            const rawStatus = !isCancelled
              ? userRsvpStatuses[evt.id] ??
                (optimisticWaitlistIds.includes(evt.id)
                  ? 'waitlisted'
                  : optimisticJoinedIds.includes(evt.id) || rsvpEventIds.includes(evt.id)
                    ? 'confirmed'
                    : null)
              : null;
            const isJoined = rawStatus !== null;
            const canManageEvt = canManageSpecificEvent(evt);
            return (
              <div key={evt.id} className="flex flex-col">
                <EventCard
                  evt={evt}
                  isJoined={isJoined}
                  userRsvpStatus={rawStatus}
                  isFocused={focusedEventId === evt.id}
                  canManageThis={canManageEvt}
                  canScanQrAttendance={qrGrantedEventIds.includes(evt.id)}
                  canDeleteEvents={canDeleteEvents}
                  submitting={submitting}
                  userUid={userUid}
                  onRsvp={(item) => void handleRsvp(item)}
                  onCancelRsvp={(item) => void handleCancelRsvp(item)}
                  onOpenGuestPass={(item) => setGuestPassTarget(item)}
                  onShare={(item) => void handleShareEvent(item)}
                  onOpenRating={(item) => {
                    setRatingTarget(item);
                    setRatingValue(5);
                    setFeedbackText('');
                  }}
                  onOpenAttendance={(item) => void openAttendanceModal(item)}
                  onDistributeTasks={(item) => setDistributeTargetEvent(item)}
                  onEdit={openEditModal}
                  onDelete={(item) => void handleDeleteEvent(item)}
                  onQuickStatusUpdate={(item, st) => void handleQuickStatusUpdate(item, st)}
                  onCalendarAdded={(item, ok) => {
                    if (ok) {
                      toast.success('تم تجهيز ملف التقويم (.ics)', item.title);
                    } else {
                      toast.info('تعذر تصدير التاريخ تلقائياً لهذه الفعالية.');
                    }
                  }}
                />
                {canManageEvt && (
                  <LinkedActivityTasksPanel
                    kind="event"
                    activityId={evt.id}
                    activityTitle={evt.title}
                    activitySummary={evt.description}
                    activityDateLabel={evt.dateLabel}
                    committeeId={evt.committeeId}
                    committeeName={evt.committeeName}
                    tasks={tasks}
                    canManage={canManageEvt}
                    onOpenTask={onOpenTask}
                    onOpenActivityTask={onOpenActivityTask}
                    onOpenNewsDraft={onOpenNewsDraft}
                    onSelectMediaStudioTab={onSelectMediaStudioTab}
                  />
                )}
              </div>
            );
          })}
        </div>
      )}

      {hasMoreEvents && onLoadMoreEvents && (
        <div className="flex justify-center pt-2">
          <button
            type="button"
            onClick={onLoadMoreEvents}
            className="min-h-[42px] px-5 py-2 rounded-lg itsu-btn-surface-tint text-xs font-bold border"
          >
            عرض المزيد من الفعاليات
          </button>
        </div>
      )}

      <EventRatingModal
        ratingTarget={ratingTarget}
        ratingValue={ratingValue}
        feedbackText={feedbackText}
        submitting={submitting}
        onRatingValueChange={setRatingValue}
        onFeedbackChange={setFeedbackText}
        onClose={() => setRatingTarget(null)}
        onSubmit={handleRatingSubmit}
      />

      <EventEditorModal
        open={showEventModal}
        editingEvent={editingEvent}
        committees={committees}
        taskForces={taskForces}
        teamCandidates={teamCandidates}
        scopedCommitteeId={scopedCommitteeId}
        formError={formError}
        submitting={submitting}
        newTitle={newTitle}
        newCategory={newCategory}
        newCommitteeId={newCommitteeId}
        newDateLabel={newDateLabel}
        newLocation={newLocation}
        newCapacity={newCapacity}
        newStatus={newStatus}
        newTermLabel={newTermLabel}
        newDesc={newDesc}
        newSessions={newSessions}
        newDirectorUid={newDirectorUid}
        newOrganizerUids={newOrganizerUids}
        newTaskForceId={newTaskForceId}
        onChangeTitle={setNewTitle}
        onChangeCategory={setNewCategory}
        onChangeCommitteeId={setNewCommitteeId}
        onChangeDateLabel={setNewDateLabel}
        onChangeLocation={setNewLocation}
        onChangeCapacity={setNewCapacity}
        onChangeStatus={setNewStatus}
        onChangeTermLabel={setNewTermLabel}
        onChangeDesc={setNewDesc}
        onChangeSessions={setNewSessions}
        onChangeDirectorUid={setNewDirectorUid}
        onChangeOrganizerUids={setNewOrganizerUids}
        onChangeTaskForceId={setNewTaskForceId}
        onClose={() => setShowEventModal(false)}
        onSubmit={handleSaveEvent}
      />

      <Suspense fallback={null}>
        {attendanceTarget && (
          <EventAttendanceModal
            attendanceTarget={attendanceTarget}
            attendanceRsvps={attendanceRsvps}
            attendanceGuestPasses={attendanceGuestPasses}
            attendanceLoading={attendanceLoading}
            selectedSessionId={selectedSessionId}
            canModerateFeedback={canManageSpecificEvent(attendanceTarget)}
            promotingId={promotingId}
            moderatingFeedbackId={moderatingFeedbackId}
            onSelectSessionId={setSelectedSessionId}
            onAddInlineSession={handleAddInlineSession}
            onClose={() => setAttendanceTargetId(null)}
            onQrScanCode={handleQrAttendanceScan}
            onToggleAttendance={(rsvp, sessId) => void handleToggleAttendance(rsvp, sessId)}
            onToggleGuestPassAttendance={(pass, sessId) =>
              void handleToggleGuestPassAttendance(pass, sessId)
            }
            onPromoteWaitlistEntry={(entry) => void handlePromoteWaitlistEntry(entry)}
            onToggleFeedbackHighlight={(cand) => void handleToggleFeedbackHighlight(cand)}
          />
        )}

        {guestPassTarget && (
          <EventGuestPassModal
            event={guestPassTarget}
            departments={resolvedDepartments}
            onClose={() => setGuestPassTarget(null)}
          />
        )}

        {distributeTargetEvent && userUid && (
          <TeamTaskDistributionModal
            open={Boolean(distributeTargetEvent)}
            activityType="event"
            activityId={distributeTargetEvent.id}
            activityTitle={distributeTargetEvent.title}
            committeeId={distributeTargetEvent.committeeId}
            committeeName={distributeTargetEvent.committeeName}
            termLabel={distributeTargetEvent.termLabel ?? activeTermLabel}
            creatorUid={userUid}
            creatorName={userName || 'إدارة اللجنة'}
            assignableMembers={assignableTeamMembers}
            onClose={() => setDistributeTargetEvent(null)}
          />
        )}
      </Suspense>
    </div>
  );
}
