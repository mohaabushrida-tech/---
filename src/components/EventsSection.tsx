import { BookOpen, Calendar, LayoutGrid, Megaphone, Plus, Search, SlidersHorizontal, Trophy, Wrench, X } from 'lucide-react';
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
import { extractCardCodeFromQrPayload } from '../utils/cardVerification';
import { formatFirestoreUiError } from '../utils/errorMessages';
import { findMatchingEventRsvp } from '../utils/qrAttendance';
import { canPublishEvent, getEffectiveScopedCommitteeId, hasMinRole } from '../utils/rbac';
import { useConfirm } from './ConfirmDialog';
import { EmptyState } from './EmptyState';
import { EventAttendanceModal } from './events/EventAttendanceModal';
import { EventCard } from './events/EventCard';
import { EventEditorModal } from './events/EventEditorModal';
import { EventRatingModal } from './events/EventRatingModal';
import { type QrScanOutcome } from './QrAttendanceScanner';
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
      const errMsg = formatFirestoreUiError(err, 'تعذر تسجيل حضورك في الفعالية.');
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
      setErrorMessage(formatFirestoreUiError(err, 'تعذر إلغاء التسجيل.'));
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
      setErrorMessage(formatFirestoreUiError(err, 'تعذر جلب كشف المسجلين.'));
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
      setErrorMessage(formatFirestoreUiError(err, 'تعذر تحديث حالة الحضور.'));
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
            return (
              <EventCard
                key={evt.id}
                evt={evt}
                isJoined={isJoined}
                canManageThis={canManageSpecificEvent(evt)}
                canDeleteEvents={canDeleteEvents}
                submitting={submitting}
                userUid={userUid}
                onRsvp={(item) => void handleRsvp(item)}
                onCancelRsvp={(item) => void handleCancelRsvp(item)}
                onOpenRating={(item) => {
                  setRatingTarget(item);
                  setRatingValue(5);
                  setFeedbackText('');
                }}
                onOpenAttendance={(item) => void openAttendanceModal(item)}
                onEdit={openEditModal}
                onDelete={(item) => void handleDeleteEvent(item)}
                onQuickStatusUpdate={(item, st) => void handleQuickStatusUpdate(item, st)}
              />
            );
          })}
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
        onChangeTitle={setNewTitle}
        onChangeCategory={setNewCategory}
        onChangeCommitteeId={setNewCommitteeId}
        onChangeDateLabel={setNewDateLabel}
        onChangeLocation={setNewLocation}
        onChangeCapacity={setNewCapacity}
        onChangeStatus={setNewStatus}
        onChangeTermLabel={setNewTermLabel}
        onChangeDesc={setNewDesc}
        onClose={() => setShowEventModal(false)}
        onSubmit={handleSaveEvent}
      />

      <EventAttendanceModal
        attendanceTarget={attendanceTarget}
        attendanceRsvps={attendanceRsvps}
        attendanceLoading={attendanceLoading}
        onClose={() => setAttendanceTarget(null)}
        onQrScanCode={handleQrAttendanceScan}
        onToggleAttendance={(rsvp) => void handleToggleAttendance(rsvp)}
      />
    </div>
  );
}
