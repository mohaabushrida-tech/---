/**
 * بوابة الطلبة العامة · الفعاليات المفتوحة
 * أبرز الصادرات: EventCard
 */
import {
  Calendar,
  CalendarPlus,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Edit3,
  MapPin,
  QrCode,
  Share2,
  Star,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react';
import type { AcademicEvent } from '../../types/itsu';
import { getEventStatusTransitionOptions } from '../../utils/core/actionStates';
import {
  buildSessionListWithLegacyFallback,
  formatActivityTeamSummary,
} from '../../utils/activities/activityGovernance';
import {
  computeEventRatingSummary,
  downloadEventIcs,
  isEventFull,
} from '../../utils/activities/eventEnhancements';
import { parseFlexibleActivityDate } from '../../utils/activities/portalCalendar';
import { CommitteeMarker } from '../../core/ui/CommitteeMarker';

interface EventCardProps {
  evt: AcademicEvent;
  isJoined: boolean;
  userRsvpStatus?: 'confirmed' | 'waitlisted' | null;
  isFocused?: boolean;
  canManageThis: boolean;
  canScanQrAttendance?: boolean;
  canDeleteEvents: boolean;
  submitting: boolean;
  userUid: string | null;
  onRsvp: (evt: AcademicEvent) => void;
  onCancelRsvp: (evt: AcademicEvent) => void;
  onOpenGuestPass: (evt: AcademicEvent) => void;
  onShare: (evt: AcademicEvent) => void;
  onOpenRating: (evt: AcademicEvent) => void;
  onOpenAttendance: (evt: AcademicEvent) => void;
  onDistributeTasks?: (evt: AcademicEvent) => void;
  onEdit: (evt: AcademicEvent) => void;
  onDelete: (evt: AcademicEvent) => void;
  onQuickStatusUpdate: (evt: AcademicEvent, nextStatus: AcademicEvent['status']) => void;
  onCalendarAdded?: (evt: AcademicEvent, ok: boolean) => void;
}

export function EventCard({
  evt,
  isJoined,
  userRsvpStatus,
  isFocused = false,
  canManageThis,
  canScanQrAttendance = false,
  canDeleteEvents,
  submitting,
  userUid,
  onRsvp,
  onCancelRsvp,
  onOpenGuestPass,
  onShare,
  onOpenRating,
  onOpenAttendance,
  onDistributeTasks,
  onEdit,
  onDelete,
  onQuickStatusUpdate,
  onCalendarAdded,
}: EventCardProps) {
  const isFull = isEventFull(evt);
  const waitlistCount = Math.max(0, evt.waitlistCount ?? 0);
  const effectiveStatus: 'confirmed' | 'waitlisted' | null =
    userRsvpStatus ?? (isJoined ? 'confirmed' : null);
  const isWaitlisted = effectiveStatus === 'waitlisted';
  const isConfirmed = effectiveStatus === 'confirmed';
  const canExportIcs = parseFlexibleActivityDate(evt.dateLabel) !== null;
  const ratingSummary = computeEventRatingSummary(evt);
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

  const nextTransitions = canManageThis ? getEventStatusTransitionOptions(evt.status) : [];
  const validSessions = buildSessionListWithLegacyFallback(evt.sessions);
  const teamParts = formatActivityTeamSummary(evt);
  const canOpenAttendance = canManageThis || canScanQrAttendance;

  return (
    <article
      id={`event-card-${evt.id}`}
      className={`itsu-card-growth border itsu-card-hover rounded-xl p-6 flex flex-col justify-between gap-5 transition-all ${
        isFocused ? 'ring-2 ring-[#0284C7] dark:ring-[#38BDF8] shadow-lg' : ''
      }`}
    >
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex flex-wrap items-center gap-2 text-[13px] text-[#475569] dark:text-[#94A3B8]">
            <CommitteeMarker
              committeeId={evt.committeeId}
              committeeName={evt.committeeName}
              compact
            />
            <span aria-hidden="true">·</span>
            <span className="font-medium text-[#0F172A] dark:text-[#E2E8F0]">{evt.category}</span>
            {evt.termLabel && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#475569] dark:text-[#94A3B8]">{evt.termLabel}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span
              className={
                evt.status === 'completed'
                  ? 'font-semibold text-[#047857] dark:text-[#34D399]'
                  : evt.status === 'ongoing'
                    ? 'font-semibold text-[#0369A1] dark:text-[#38BDF8]'
                    : 'font-semibold text-[#0F172A] dark:text-[#F1F5F9]'
              }
            >
              {statusText}
            </span>
          </div>

          {(canOpenAttendance || canManageThis) && (
            <div className="flex flex-wrap items-center gap-1.5">
              {canOpenAttendance && (
                <button
                  type="button"
                  onClick={() => onOpenAttendance(evt)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#203959] text-[11px] font-semibold text-[#0369A1] dark:text-[#38BDF8] hover:bg-[#F0F9FF] dark:hover:bg-[#0C2A44] whitespace-nowrap"
                  aria-label={`كشف حضور فعالية ${evt.title}`}
                >
                  <ClipboardCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>كشف الحضور</span>
                </button>
              )}
              {canManageThis && onDistributeTasks && (
                <button
                  type="button"
                  onClick={() => onDistributeTasks(evt)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#A7F3D0] dark:border-[#1A5247] text-[11px] font-semibold text-[#047857] dark:text-[#34D399] hover:bg-[#ECFDF5] dark:hover:bg-[#0A2E26] whitespace-nowrap"
                  aria-label={`توزيع فريق عمل فعالية ${evt.title}`}
                >
                  <Users className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>توزيع فريق</span>
                </button>
              )}
              {canManageThis && (
                <button
                  type="button"
                  onClick={() => onEdit(evt)}
                  className="p-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#203959] text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F8FAFC] dark:hover:bg-[#132944]"
                  aria-label={`تعديل فعالية ${evt.title}`}
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
              )}
              {canManageThis && canDeleteEvents && (
                <button
                  type="button"
                  onClick={() => onDelete(evt)}
                  className="p-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#203959] text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#3A1219]"
                  aria-label={`حذف فعالية ${evt.title}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>

        <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9] mb-2">{evt.title}</h2>
        <p className="text-sm text-[#475569] dark:text-[#94A3B8] leading-relaxed mb-5">{evt.description}</p>

        <div className="space-y-2 text-xs text-[#475569] dark:text-[#94A3B8] pt-4 border-t border-[#E2E8F0] dark:border-[#1E3B3E]">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8] shrink-0" aria-hidden="true" />
            <span>{evt.dateLabel}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8] shrink-0" aria-hidden="true" />
            <span>{evt.location}</span>
          </div>
          {(validSessions.length > 0 || teamParts.length > 0) && (
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-[#334155] dark:text-[#CBD5E1]">
              {validSessions.length > 0 && (
                <span className="font-semibold text-[#0369A1] dark:text-[#38BDF8]">
                  {validSessions.length} جلسات مجدولة
                </span>
              )}
              {validSessions.length > 0 && teamParts.length > 0 && <span aria-hidden="true">·</span>}
              {teamParts.length > 0 && <span>{teamParts.join(' · ')}</span>}
            </div>
          )}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <Users className="w-4 h-4 text-[#047857] dark:text-[#34D399] shrink-0" aria-hidden="true" />
                <span>
                  المقاعد المحجوزة:{' '}
                  <span dir="ltr" className="inline-block font-mono-tabular font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                    {evt.attendeesCount} / {evt.capacity}
                  </span>
                </span>
                {waitlistCount > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-[#B45309] dark:text-[#FBBF24] font-mono-tabular">
                      {waitlistCount} في الانتظار
                    </span>
                  </>
                )}
              </div>
              <span className="font-mono-tabular text-[#0369A1] dark:text-[#38BDF8] font-semibold">{occupancy}%</span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-[#DCE9F2] dark:bg-[#19324D] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  occupancy >= 90 ? 'bg-[#B91C1C]' : 'itsu-gradient-bar'
                }`}
                style={{ width: `${occupancy}%` }}
              />
            </div>
          </div>

          {evt.status === 'completed' && ratingSummary.count > 0 && (
            <div className="pt-3 mt-3 border-t border-[#E2E8F0] dark:border-[#1E3B3E] space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <Star className="w-4 h-4 text-[#D97706] dark:text-[#FBBF24] fill-[#D97706] dark:fill-[#FBBF24] shrink-0" aria-hidden="true" />
                <span className="font-bold text-[#0F172A] dark:text-[#F1F5F9] font-mono-tabular">
                  {ratingSummary.average.toFixed(1)} / 5
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular text-[#475569] dark:text-[#94A3B8]">
                  بناءً على {ratingSummary.count} {ratingSummary.count === 1 ? 'تقييم' : 'تقييمات'}
                </span>
              </div>
              {ratingSummary.highlights.length > 0 && (
                <ul className="space-y-1.5 pr-1">
                  {ratingSummary.highlights.map((item) => (
                    <li
                      key={item.id}
                      className="text-[11px] leading-relaxed text-[#334155] dark:text-[#CBD5E1] border-r-2 border-[#BAE6FD] dark:border-[#1D4B73] pr-2.5"
                    >
                      <span>«{item.comment}»</span>
                      <span className="mr-1.5 text-[#D97706] dark:text-[#FBBF24] font-mono-tabular font-semibold">
                        {item.rating}/5
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="pt-4 border-t border-[#E2E8F0] dark:border-[#1E3B3E] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {isConfirmed ? (
              <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-[13px] font-semibold bg-[#ECFDF5] dark:bg-[#0A2E26] text-[#047857] dark:text-[#6EE7B7] border border-[#A7F3D0] dark:border-[#1A5247] whitespace-nowrap">
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>تم تأكيد التسجيل</span>
              </span>
            ) : isWaitlisted ? (
              <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-[13px] font-semibold bg-[#FFFBEB] dark:bg-[#3A280A] text-[#B45309] dark:text-[#FCD34D] border border-[#FDE68A] dark:border-[#784E14] whitespace-nowrap">
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>في قائمة الانتظار</span>
              </span>
            ) : evt.status === 'completed' ? (
              <span className="px-3.5 py-2 rounded-lg text-[13px] font-semibold bg-[#F8FAFC] dark:bg-[#102238] text-[#475569] dark:text-[#94A3B8] border border-[#E2E8F0] dark:border-[#203959] whitespace-nowrap">
                انتهت الفعالية
              </span>
            ) : (
              <button
                type="button"
                disabled={submitting}
                onClick={() => onRsvp(evt)}
                className={`min-h-[40px] px-4 py-2 rounded-lg text-[13px] font-semibold whitespace-nowrap disabled:opacity-50 ${
                  isFull
                    ? 'bg-[#FFFBEB] dark:bg-[#3A280A] text-[#B45309] dark:text-[#FCD34D] border border-[#FDE68A] dark:border-[#784E14] hover:opacity-90'
                    : 'itsu-btn-growth-gradient'
                }`}
              >
                {isFull ? 'انضم لقائمة الانتظار' : 'تسجيل الحضور'}
              </button>
            )}

            {!isConfirmed && !isWaitlisted && evt.status !== 'completed' && (
              <button
                type="button"
                disabled={submitting}
                onClick={() => onOpenGuestPass(evt)}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#BAE6FD] dark:border-[#1D4B73] bg-[#F0F9FF] dark:bg-[#0C2A44] text-xs font-semibold text-[#0369A1] dark:text-[#7DD3FC] hover:opacity-90 whitespace-nowrap disabled:opacity-50"
              >
                <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isFull ? 'انتظار برقم القيد' : 'تسجيل سريع برقم القيد'}</span>
              </button>
            )}

            {(isConfirmed || isWaitlisted) && evt.status !== 'completed' && userUid && (
              <button
                type="button"
                disabled={submitting}
                onClick={() => onCancelRsvp(evt)}
                className="min-h-[40px] inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-[#FECACA] dark:border-[#7F1D1D] text-xs font-semibold text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#3A1219] whitespace-nowrap"
              >
                <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isWaitlisted ? 'مغادرة الانتظار' : 'إلغاء التسجيل'}</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1">
            {canExportIcs && evt.status !== 'completed' && (
              <button
                type="button"
                onClick={() => {
                  const ok = downloadEventIcs(evt);
                  onCalendarAdded?.(evt, ok);
                }}
                aria-label={`إضافة فعالية ${evt.title} إلى التقويم`}
                className="min-h-[40px] px-2 -my-1 inline-flex items-center gap-1 text-xs font-semibold text-[#047857] dark:text-[#6EE7B7] hover:underline whitespace-nowrap rounded-lg hover:bg-[#ECFDF5] dark:hover:bg-[#0A2E26]"
              >
                <CalendarPlus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>أضف للتقويم</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onShare(evt)}
              aria-label={`مشاركة رابط فعالية ${evt.title}`}
              className="min-h-[40px] px-2 -my-1 inline-flex items-center gap-1 text-xs font-semibold text-[#475569] dark:text-[#CBD5E1] hover:text-[#0284C7] dark:hover:text-[#38BDF8] whitespace-nowrap rounded-lg hover:bg-[#F8FAFC] dark:hover:bg-[#132944]"
            >
              <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>مشاركة</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenRating(evt)}
              className="min-h-[40px] px-2 -my-1 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0369A1] dark:text-[#38BDF8] hover:underline whitespace-nowrap"
            >
              <Star className="w-3.5 h-3.5" aria-hidden="true" />
              <span>تقييم وملاحظات</span>
            </button>
          </div>
        </div>

        {canManageThis && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E2E8F0] dark:border-[#1E3B3E] text-[11px]">
            <span className="text-[#475569] dark:text-[#94A3B8]">حالة التنفيذ:</span>
            <span className="px-2 py-1 rounded bg-[#0F172A] dark:bg-[#162C46] text-white font-semibold">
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
                onClick={() => onQuickStatusUpdate(evt, st)}
                className="px-2 py-1 rounded border bg-white dark:bg-[#102238] text-[#475569] dark:text-[#CBD5E1] border-[#E2E8F0] dark:border-[#244166] hover:text-[#0F172A] dark:hover:text-[#FFFFFF] hover:border-[#CBD5E1] dark:hover:border-[#38BDF8] transition-colors"
              >
                {st === 'upcoming'
                  ? 'تعيين كقادمة'
                  : st === 'ongoing'
                    ? 'تعيين كجارية الآن'
                    : 'إنهاء ووضعها مكتملة'}
              </button>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}
