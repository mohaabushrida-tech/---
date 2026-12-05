import { BookOpen, Calendar, CheckCircle2, ClipboardCheck, Edit3, LayoutGrid, MapPin, Megaphone, Plus, Search, SlidersHorizontal, Star, Trash2, Trophy, Users, Wrench, X, XCircle } from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  cancelEventRsvp,
  createAcademicEvent,
  deleteAcademicEvent,
  fetchEventRsvpsForAttendance,
  submitEventRsvpOrRating,
  toggleEventAttendance,
  updateAcademicEvent,
  updateAcademicEventStatus,
  verifyMembershipCard,
} from '../services/itsuService';
import type {
  AcademicEvent,
  Committee,
  EventCategory,
  EventRsvp,
  UserRole,
} from '../types/itsu';
import { getEventStatusTransitionOptions } from '../utils/actionStates';
import { extractCardCodeFromQrPayload } from '../utils/cardVerification';
import { findMatchingEventRsvp } from '../utils/qrAttendance';
import { canPublishEvent, getEffectiveScopedCommitteeId, hasMinRole } from '../utils/rbac';
import { CommitteeMarker } from './CommitteeMarker';
import { useConfirm } from './ConfirmDialog';
import { EmptyState } from './EmptyState';
import { QrAttendanceScanner, type QrScanOutcome } from './QrAttendanceScanner';
import { useToast } from './ToastProvider';

interface EventsSectionProps {
  events: AcademicEvent[];
  committees: Committee[];
  userUid: string | null;
  userName: string | null;
  userRole: UserRole;
  userCommitteeId?: string;
  activeTermLabel?: string;
  rsvpEventIds: string[];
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
  userUid,
  userName,
  userRole,
  userCommitteeId,
  activeTermLabel,
  rsvpEventIds,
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
  const [cancelledIds, setCancelledIds] = useState<string[]>([]);
  const [ratingTarget, setRatingTarget] = useState<AcademicEvent | null>(null);
  const [ratingValue, setRatingValue] = useState<number>(5);
  const [feedbackText, setFeedbackText] = useState<string>('');

  const [attendanceTarget, setAttendanceTarget] = useState<AcademicEvent | null>(null);
  const [attendanceRsvps, setAttendanceRsvps] = useState<EventRsvp[]>([]);
  const [attendanceLoading, setAttendanceLoading] = useState(false);

  const [showEventModal, setShowEventModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState<AcademicEvent | null>(null);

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
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const canManageEvents = canPublishEvent(userRole);
  const canDeleteEvents = hasMinRole(userRole, 'executive');

  const canManageSpecificEvent = (evt: AcademicEvent) =>
    canManageEvents && (!scopedCommitteeId || evt.committeeId === scopedCommitteeId);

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

  const availableTerms = useMemo(() => {
    const set = new Set<string>();
    if (activeTermLabel?.trim()) set.add(activeTermLabel.trim());
    for (const evt of events) {
      if (evt.termLabel?.trim()) set.add(evt.termLabel.trim());
    }
    return Array.from(set);
  }, [events, activeTermLabel]);

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return events.filter((e) => {
      const matchCat = selectedCategory === 'الكل' || e.category === selectedCategory;
      const matchComm = committeeFilter === 'all' || e.committeeId === committeeFilter;
      const matchTerm = termFilter === 'all' || (e.termLabel ?? '') === termFilter;
      const matchQuery =
        !q ||
        e.title.toLowerCase().includes(q) ||
        e.description.toLowerCase().includes(q) ||
        e.location.toLowerCase().includes(q) ||
        e.committeeName.toLowerCase().includes(q);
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
      (rsvpEventIds.includes(evt.id) || optimisticJoinedIds.includes(evt.id)) &&
      !cancelledIds.includes(evt.id);
    if (isAlreadyJoined) return;
    if (evt.attendeesCount >= evt.capacity) {
      const fullMsg = `عذراً، اكتملت المقاعد المتاحة لفعالية «${evt.title}».`;
      setErrorMessage(fullMsg);
      toast.error(fullMsg);
      return;
    }

    setSubmitting(true);
    try {
      await submitEventRsvpOrRating({
        eventId: evt.id,
        uid: userUid,
        studentName: userName || 'طالب مسجل',
        currentAttendeesCount: evt.attendeesCount,
      });
      setCancelledIds((prev) => prev.filter((id) => id !== evt.id));
      setOptimisticJoinedIds((prev) => Array.from(new Set([...prev, evt.id])));
      onRsvpChanged();
      const okMsg = `تم تأكيد تسجيلك في «${evt.title}».`;
      setStatusMessage(okMsg);
      toast.success(okMsg);
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'تعذر تسجيل حضورك في الفعالية.';
      setErrorMessage(errMsg);
      toast.error(errMsg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelRsvp = async (evt: AcademicEvent) => {
    if (!userUid) return;
    setErrorMessage(null);
    const confirmed = await confirm({
      title: 'تأكيد إلغاء التسجيل',
      message: `هل تريد إلغاء تسجيل حضورك في فعالية «${evt.title}» لإتاحة المقعد لطالب آخر؟`,
      confirmLabel: 'إلغاء التسجيل',
      tone: 'danger',
    });
    if (!confirmed) return;

    setSubmitting(true);
    try {
      await cancelEventRsvp(evt.id, userUid);
      setOptimisticJoinedIds((prev) => prev.filter((id) => id !== evt.id));
      setCancelledIds((prev) => Array.from(new Set([...prev, evt.id])));
      onRsvpChanged();
      setStatusMessage(`تم إلغاء تسجيلك في «${evt.title}» وتحرير المقعد بنجاح.`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'تعذر إلغاء التسجيل.');
    } finally {
      setSubmitting(false);
    }
  };

  const openAttendanceModal = async (evt: AcademicEvent) => {
    setAttendanceTarget(evt);
    setAttendanceLoading(true);
    setErrorMessage(null);
    try {
      const list = await fetchEventRsvpsForAttendance(evt.id);
      setAttendanceRsvps(list);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'تعذر جلب كشف المسجلين.');
    } finally {
      setAttendanceLoading(false);
    }
  };

  const handleToggleAttendance = async (rsvp: EventRsvp) => {
    if (!attendanceTarget) return;
    const nextAttended = !rsvp.attended;
    try {
      await toggleEventAttendance(attendanceTarget.id, rsvp.uid, nextAttended);
      setAttendanceRsvps((prev) =>
        prev.map((item) =>
          item.uid === rsvp.uid ? { ...item, attended: nextAttended } : item
        )
      );
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'تعذر تحديث حالة الحضور.');
    }
  };

  const handleQrAttendanceScan = async (rawPayload: string): Promise<QrScanOutcome> => {
    if (!attendanceTarget) {
      return { ok: false, message: 'لم يتم تحديد فعالية مفتوحة للتحضير.' };
    }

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
        message: `تم تسجيل حضور «${match.holderLabel}» مسبقاً في هذه الفعالية.`,
      };
    }

    try {
      await toggleEventAttendance(attendanceTarget.id, match.rsvp.uid, true);
      setAttendanceRsvps((prev) =>
        prev.map((item) =>
          item.uid === match.rsvp.uid ? { ...item, attended: true } : item
        )
      );
      toast.success(`تم تحضير «${match.holderLabel}» بالمسح الضوئي.`);
      return {
        ok: true,
        message: `تم تأكيد حضور «${match.holderLabel}» بنجاح.`,
      };
    } catch (err) {
      return {
        ok: false,
        message: err instanceof Error ? err.message : 'تعذر حفظ حالة الحضور.',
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
      const errMsg = err instanceof Error ? err.message : 'تعذر إرسال التقييم.';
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
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'تعذر حفظ بيانات الفعالية.');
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
      const errMsg = err instanceof Error ? err.message : 'تعذر تحديث حالة الفعالية.';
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
      setErrorMessage(err instanceof Error ? err.message : 'تعذر حذف الفعالية.');
    }
  };

  return (
    <div className="space-y-8">
      {/* Editorial Section Header directly on #F8FAFC */}
      <div className="border-b border-[#E2E8F0] pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-[#0369A1]">
            التحديثات الأكاديمية المستمرة · ITSU
          </div>
          <h1 className="font-display text-3xl font-extrabold text-[#0F172A]">
            الأنشطة والفعاليات الأكاديمية
          </h1>
          <p className="text-sm text-[#475569] max-w-2xl">
            تصفّح الورش والندوات القادمة، واحجز مقعدك أو قيّم الفعالية بضغطة واحدة.
          </p>
        </div>

        {canManageEvents && (
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#047857] text-white text-sm font-semibold hover:bg-[#065F46] transition-colors whitespace-nowrap self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>نشر فعالية جديدة</span>
          </button>
        )}
      </div>

      {/* Simplified Search + Category Filters + Optional Advanced Drawer */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 space-y-3">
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
                  className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-[13px] font-semibold border transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#F0F9FF] text-[#0369A1] border-[#0284C7]'
                      : 'bg-[#F8FAFC] text-[#475569] border-[#E2E8F0] hover:text-[#0F172A]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{cat}</span>
                </button>
              );
            })}
          </div>

          <div className="text-xs font-mono-tabular text-[#475569]">
            عدد الفعاليات: {filteredEvents.length}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-[#475569] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث بالعنوان أو المكان أو اللجنة..."
              aria-label="بحث في الفعاليات"
              className="w-full min-h-[42px] rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] pr-9 pl-3 py-2 text-xs focus:bg-white focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowAdvancedFilters((prev) => !prev)}
            className={`min-h-[42px] inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap ${
              showAdvancedFilters || committeeFilter !== 'all' || termFilter !== 'all'
                ? 'bg-[#F0F9FF] border-[#0284C7] text-[#0369A1]'
                : 'bg-[#F8FAFC] border-[#CBD5E1] text-[#0F172A] hover:bg-white'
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
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#E2E8F0]">
            <select
              aria-label="تصفية حسب اللجنة"
              value={committeeFilter}
              onChange={(e) => setCommitteeFilter(e.target.value)}
              className="rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 text-xs font-medium text-[#0F172A]"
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
              className="rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 text-xs font-medium text-[#0F172A]"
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
          className="p-3.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs font-medium text-[#B91C1C] flex items-center justify-between"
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
          className="p-3.5 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-xs font-medium text-[#047857] flex items-center justify-between"
        >
          <span>{statusMessage}</span>
          <button type="button" onClick={() => setStatusMessage(null)} aria-label="إغلاق الرسالة">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Events Grid (Single Elevation White Cards) */}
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
            const isJoined =
              (rsvpEventIds.includes(evt.id) || optimisticJoinedIds.includes(evt.id)) &&
              !cancelledIds.includes(evt.id);
            const isFull = evt.attendeesCount >= evt.capacity;
            const occupancy = Math.min(
              100,
              Math.round((evt.attendeesCount / Math.max(1, evt.capacity)) * 100)
            );
            const statusText =
              evt.status === 'completed'
                ? 'مكتملة'
                : evt.status === 'ongoing'
                  ? 'جارية الآن'
                  : 'قادمة';
            const canManageThis = canManageSpecificEvent(evt);

            return (
              <article
                key={evt.id}
                className="bg-white border border-[#E2E8F0] rounded-xl p-6 flex flex-col justify-between gap-5"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div className="flex flex-wrap items-center gap-2 text-[13px] text-[#475569]">
                      <CommitteeMarker
                        committeeId={evt.committeeId}
                        committeeName={evt.committeeName}
                        compact
                      />
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-[#0F172A]">{evt.category}</span>
                      {evt.termLabel && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#475569]">{evt.termLabel}</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          evt.status === 'completed'
                            ? 'font-semibold text-[#047857]'
                            : evt.status === 'ongoing'
                              ? 'font-semibold text-[#0369A1]'
                              : 'font-semibold text-[#0F172A]'
                        }
                      >
                        {statusText}
                      </span>
                    </div>

                    {canManageThis && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void openAttendanceModal(evt)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[#E2E8F0] text-[11px] font-semibold text-[#0369A1] hover:bg-[#F0F9FF]"
                          aria-label={`كشف حضور فعالية ${evt.title}`}
                        >
                          <ClipboardCheck className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>كشف الحضور</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(evt)}
                          className="p-1.5 rounded-lg border border-[#E2E8F0] text-[#0F172A] hover:bg-[#F8FAFC]"
                          aria-label={`تعديل فعالية ${evt.title}`}
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        {canDeleteEvents && (
                          <button
                            type="button"
                            onClick={() => void handleDeleteEvent(evt)}
                            className="p-1.5 rounded-lg border border-[#E2E8F0] text-[#B91C1C] hover:bg-[#FEF2F2]"
                            aria-label={`حذف فعالية ${evt.title}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  <h2 className="font-display text-lg font-bold text-[#0F172A] mb-2">
                    {evt.title}
                  </h2>
                  <p className="text-sm text-[#475569] leading-relaxed mb-5">
                    {evt.description}
                  </p>

                  <div className="space-y-2 text-xs text-[#475569] pt-4 border-t border-[#E2E8F0]">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-[#0284C7] shrink-0" aria-hidden="true" />
                      <span>{evt.dateLabel}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-[#0284C7] shrink-0" aria-hidden="true" />
                      <span>{evt.location}</span>
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <Users className="w-4 h-4 text-[#047857] shrink-0" aria-hidden="true" />
                          <span>
                            المقاعد المحجوزة:{' '}
                            <span dir="ltr" className="inline-block font-mono-tabular font-semibold text-[#0F172A]">
                              {evt.attendeesCount} / {evt.capacity}
                            </span>
                          </span>
                        </div>
                        <span className="font-mono-tabular text-[#0369A1] font-semibold">
                          {occupancy}%
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-[#E2E8F0] overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            occupancy >= 90 ? 'bg-[#B91C1C]' : 'bg-[#0284C7]'
                          }`}
                          style={{ width: `${occupancy}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-[#E2E8F0] space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      {isJoined ? (
                        <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-[13px] font-semibold bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0] whitespace-nowrap">
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>تم تأكيد التسجيل</span>
                        </span>
                      ) : evt.status === 'completed' || isFull ? (
                        <span className="px-3.5 py-2 rounded-lg text-[13px] font-semibold bg-[#F8FAFC] text-[#475569] border border-[#E2E8F0] whitespace-nowrap">
                          {evt.status === 'completed' ? 'انتهت الفعالية' : 'اكتمل العدد'}
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => void handleRsvp(evt)}
                          className="px-4 py-2 rounded-lg text-[13px] font-semibold transition-colors whitespace-nowrap bg-[#0284C7] text-white hover:bg-[#0369A1] disabled:opacity-50"
                        >
                          تسجيل الحضور
                        </button>
                      )}

                      {isJoined && evt.status !== 'completed' && userUid && (
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => void handleCancelRsvp(evt)}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-[#FECACA] text-xs font-semibold text-[#B91C1C] hover:bg-[#FEF2F2] whitespace-nowrap"
                        >
                          <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>إلغاء التسجيل</span>
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setRatingTarget(evt);
                        setRatingValue(5);
                        setFeedbackText('');
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0369A1] hover:underline whitespace-nowrap"
                    >
                      <Star className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>تقييم وملاحظات</span>
                    </button>
                  </div>

                  {canManageThis && (() => {
                    const nextTransitions = getEventStatusTransitionOptions(evt.status);
                    return (
                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E2E8F0] text-[11px]">
                        <span className="text-[#475569]">حالة التنفيذ:</span>
                        <span className="px-2 py-1 rounded bg-[#0F172A] text-white font-semibold">
                          {evt.status === 'upcoming'
                            ? 'قادمة'
                            : evt.status === 'ongoing'
                              ? 'جارية الآن'
                              : 'مكتملة ومنتهية'}
                        </span>
                        {nextTransitions.map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => void handleQuickStatusUpdate(evt, st)}
                            className="px-2 py-1 rounded border bg-white text-[#475569] border-[#E2E8F0] hover:text-[#0F172A] hover:border-[#CBD5E1] transition-colors"
                          >
                            {st === 'upcoming'
                              ? 'تعيين كقادمة'
                              : st === 'ongoing'
                                ? 'تعيين كجارية الآن'
                                : 'إنهاء ووضعها مكتملة'}
                          </button>
                        ))}
                      </div>
                    );
                  })()}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Rating Modal */}
      {ratingTarget && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#0F172A]/45"
          role="dialog"
          aria-modal="true"
          aria-labelledby="rating-modal-title"
          onClick={() => setRatingTarget(null)}
        >
          <form
            onSubmit={handleRatingSubmit}
            onClick={(e) => e.stopPropagation()}
            className="itsu-sheet-enter bg-white border border-[#E2E8F0] rounded-t-2xl sm:rounded-xl sm:max-w-md w-full p-5 sm:p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:pb-6 space-y-5 shadow-xl"
          >
            <div className="w-10 h-1 rounded-full bg-[#CBD5E1] mx-auto -mt-1.5 sm:hidden" aria-hidden="true" />
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3.5">
              <h3 id="rating-modal-title" className="font-display text-base sm:text-lg font-bold text-[#0F172A]">
                تقييم الفعالية ومؤشر الرضا
              </h3>
              <button
                type="button"
                onClick={() => setRatingTarget(null)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[#475569] hover:bg-[#F8FAFC]"
                aria-label="إغلاق نافذة التقييم"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs font-medium text-[#475569]">{ratingTarget.title}</p>

            <div>
              <label className="block text-xs font-semibold text-[#0F172A] mb-2">
                مستوى الرضا العام (من 1 إلى 5)
              </label>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRatingValue(n)}
                    className={`w-10 h-10 rounded-lg font-mono-tabular text-sm font-bold border transition-colors ${
                      ratingValue === n
                        ? 'bg-[#0F172A] text-white border-[#0F172A]'
                        : 'bg-[#F8FAFC] text-[#475569] border-[#E2E8F0] hover:border-[#CBD5E1]'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="rating-feedback" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                مقترحات أو ملاحظات التطوير (اختياري)
              </label>
              <textarea
                id="rating-feedback"
                rows={3}
                value={feedbackText}
                onChange={(e) => setFeedbackText(e.target.value)}
                placeholder="اكتب رأيك حول المحتوى والتنظيم..."
                className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#E2E8F0]">
              <button
                type="button"
                onClick={() => setRatingTarget(null)}
                className="px-4 py-2 rounded-lg border border-[#E2E8F0] text-xs font-semibold text-[#475569] hover:text-[#0F172A]"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46]"
              >
                إرسال التقييم
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Create / Edit Event Modal */}
      {showEventModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#0F172A]/45"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-event-title"
          onClick={() => setShowEventModal(false)}
        >
          <form
            onSubmit={handleSaveEvent}
            onClick={(e) => e.stopPropagation()}
            className="itsu-sheet-enter bg-white border border-[#E2E8F0] rounded-t-2xl sm:rounded-xl sm:max-w-lg w-full max-h-[90dvh] overflow-y-auto p-5 sm:p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:pb-6 space-y-4 shadow-xl"
          >
            <div className="w-10 h-1 rounded-full bg-[#CBD5E1] mx-auto -mt-1.5 sm:hidden" aria-hidden="true" />
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3.5">
              <h3 id="create-event-title" className="font-display text-base sm:text-lg font-bold text-[#0F172A]">
                {editingEvent ? 'تعديل بيانات الفعالية' : 'نشر نشاط أو فعالية أكاديمية'}
              </h3>
              <button
                type="button"
                onClick={() => setShowEventModal(false)}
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
                <label htmlFor="evt-title" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                  عنوان الفعالية
                </label>
                <input
                  id="evt-title"
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                  placeholder="مثال: ورشة أساسيات الذكاء الاصطناعي"
                />
              </div>

              <div>
                <label htmlFor="evt-cat" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                  التصنيف
                </label>
                <select
                  id="evt-cat"
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as EventCategory)}
                  className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm bg-white focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                >
                  <option value="ورشة تقنية">ورشة تقنية</option>
                  <option value="ندوة أكاديمية">ندوة أكاديمية</option>
                  <option value="مسابقة برمجية">مسابقة برمجية</option>
                  <option value="إعلان رسمي">إعلان رسمي</option>
                </select>
              </div>

              <div>
                <label htmlFor="evt-comm" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                  اللجنة المنظمة
                </label>
                <select
                  id="evt-comm"
                  value={scopedCommitteeId ?? newCommitteeId}
                  disabled={Boolean(scopedCommitteeId)}
                  onChange={(e) => setNewCommitteeId(e.target.value)}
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
                <label htmlFor="evt-date" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                  الموعد والتاريخ
                </label>
                <input
                  id="evt-date"
                  type="text"
                  value={newDateLabel}
                  onChange={(e) => setNewDateLabel(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                  placeholder="15 ديسمبر 2026 · 10:00 ص"
                />
              </div>

              <div>
                <label htmlFor="evt-loc" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                  المكان
                </label>
                <input
                  id="evt-loc"
                  type="text"
                  value={newLocation}
                  onChange={(e) => setNewLocation(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                  placeholder="مدرج الكلية"
                />
              </div>

              <div>
                <label htmlFor="evt-cap" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                  السعة الاستيعابية
                </label>
                <input
                  id="evt-cap"
                  type="number"
                  min={1}
                  max={5000}
                  value={newCapacity}
                  onChange={(e) => setNewCapacity(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm font-mono-tabular focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                />
              </div>

              {editingEvent && (
                <div>
                  <label htmlFor="evt-status" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                    حالة الفعالية
                  </label>
                  <select
                    id="evt-status"
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value as AcademicEvent['status'])}
                    className="w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-sm bg-white"
                  >
                    <option value="upcoming">قادمة</option>
                    <option value="ongoing">جارية الآن</option>
                    <option value="completed">مكتملة</option>
                  </select>
                </div>
              )}

              <div>
                <label htmlFor="evt-term" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                  الفصل / الدورة الأكاديمية
                </label>
                <input
                  id="evt-term"
                  type="text"
                  value={newTermLabel}
                  onChange={(e) => setNewTermLabel(e.target.value)}
                  placeholder="خريف 2026 / 2027"
                  className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="evt-desc" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                  تفاصيل النشاط
                </label>
                <textarea
                  id="evt-desc"
                  rows={3}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
                  placeholder="وصف أهداف الفعالية والفئة المستهدفة..."
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
              <button
                type="button"
                onClick={() => setShowEventModal(false)}
                className="px-4 py-2 rounded-lg border border-[#E2E8F0] text-xs font-semibold text-[#475569] hover:text-[#0F172A]"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:bg-[#065F46]"
              >
                {editingEvent ? 'حفظ التعديلات' : 'حفظ ونشر'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Attendance Tracking Modal */}
      {attendanceTarget && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#0F172A]/45"
          role="dialog"
          aria-modal="true"
          aria-labelledby="attendance-modal-title"
          onClick={() => setAttendanceTarget(null)}
        >
          <div
            className="itsu-sheet-enter bg-white border border-[#E2E8F0] rounded-t-2xl sm:rounded-xl sm:max-w-xl w-full p-5 sm:p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:pb-6 space-y-4 shadow-xl max-h-[85dvh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-[#CBD5E1] mx-auto -mt-1.5 sm:hidden shrink-0" aria-hidden="true" />
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3.5 shrink-0">
              <div>
                <h3 id="attendance-modal-title" className="font-display text-base sm:text-lg font-bold text-[#0F172A]">
                  كشف حضور فعالية: {attendanceTarget.title}
                </h3>
                <p className="text-xs text-[#475569] font-mono-tabular">
                  إجمالي المسجلين: {attendanceRsvps.length} · الحضور الفعلي:{' '}
                  {attendanceRsvps.filter((r) => r.attended).length}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAttendanceTarget(null)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[#475569] hover:bg-[#F8FAFC]"
                aria-label="إغلاق كشف الحضور"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {!attendanceLoading && (
              <div className="shrink-0">
                <QrAttendanceScanner
                  title="تحضير الحضور بالكاميرا (QR)"
                  subtitle="امسح رمز QR على بطاقة العضوية لتسجيل حضور الطالب في هذه الفعالية فوراً."
                  placeholder="ITSU-2026-0001 أو اسم الطالب"
                  onScanCode={handleQrAttendanceScan}
                />
              </div>
            )}

            {attendanceLoading ? (
              <div className="py-10 text-center text-xs text-[#475569]">
                جارٍ تحميل كشف المسجلين...
              </div>
            ) : attendanceRsvps.length === 0 ? (
              <div className="py-10 text-center text-xs text-[#475569]">
                لا يوجد طلبة مسجلون في هذه الفعالية حتى الآن.
              </div>
            ) : (
              <div className="overflow-y-auto divide-y divide-[#E2E8F0] border border-[#E2E8F0] rounded-lg">
                {attendanceRsvps.map((rsvp) => (
                  <div key={rsvp.uid} className="p-3.5 flex items-center justify-between gap-3 text-xs">
                    <div>
                      <div className="font-semibold text-[#0F172A]">{rsvp.studentName}</div>
                      {typeof rsvp.rating === 'number' && (
                        <div className="text-[11px] text-[#475569]">
                          التقييم: <span className="font-mono-tabular font-bold">{rsvp.rating}/5</span>
                          {rsvp.feedback ? ` · ${rsvp.feedback}` : ''}
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleToggleAttendance(rsvp)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                        rsvp.attended
                          ? 'bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0]'
                          : 'bg-[#F8FAFC] text-[#475569] border border-[#E2E8F0] hover:text-[#0F172A]'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{rsvp.attended ? 'حاضر (مؤكد)' : 'تسجيل حضور'}</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
