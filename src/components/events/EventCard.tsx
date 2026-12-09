import { Calendar, CheckCircle2, ClipboardCheck, Edit3, MapPin, Star, Trash2, Users, XCircle } from 'lucide-react';
import type { AcademicEvent } from '../../types/itsu';
import { getEventStatusTransitionOptions } from '../../utils/actionStates';
import { CommitteeMarker } from '../CommitteeMarker';

interface EventCardProps {
  evt: AcademicEvent;
  isJoined: boolean;
  canManageThis: boolean;
  canDeleteEvents: boolean;
  submitting: boolean;
  userUid: string | null;
  onRsvp: (evt: AcademicEvent) => void;
  onCancelRsvp: (evt: AcademicEvent) => void;
  onOpenRating: (evt: AcademicEvent) => void;
  onOpenAttendance: (evt: AcademicEvent) => void;
  onEdit: (evt: AcademicEvent) => void;
  onDelete: (evt: AcademicEvent) => void;
  onQuickStatusUpdate: (evt: AcademicEvent, nextStatus: AcademicEvent['status']) => void;
}

export function EventCard({
  evt,
  isJoined,
  canManageThis,
  canDeleteEvents,
  submitting,
  userUid,
  onRsvp,
  onCancelRsvp,
  onOpenRating,
  onOpenAttendance,
  onEdit,
  onDelete,
  onQuickStatusUpdate,
}: EventCardProps) {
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

  const nextTransitions = canManageThis ? getEventStatusTransitionOptions(evt.status) : [];

  return (
    <article className="bg-white border border-[#E2E8F0] rounded-xl p-6 flex flex-col justify-between gap-5">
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
                onClick={() => onOpenAttendance(evt)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[#E2E8F0] text-[11px] font-semibold text-[#0369A1] hover:bg-[#F0F9FF]"
                aria-label={`كشف حضور فعالية ${evt.title}`}
              >
                <ClipboardCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>كشف الحضور</span>
              </button>
              <button
                type="button"
                onClick={() => onEdit(evt)}
                className="p-1.5 rounded-lg border border-[#E2E8F0] text-[#0F172A] hover:bg-[#F8FAFC]"
                aria-label={`تعديل فعالية ${evt.title}`}
              >
                <Edit3 className="w-3.5 h-3.5" />
              </button>
              {canDeleteEvents && (
                <button
                  type="button"
                  onClick={() => onDelete(evt)}
                  className="p-1.5 rounded-lg border border-[#E2E8F0] text-[#B91C1C] hover:bg-[#FEF2F2]"
                  aria-label={`حذف فعالية ${evt.title}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>

        <h2 className="font-display text-lg font-bold text-[#0F172A] mb-2">{evt.title}</h2>
        <p className="text-sm text-[#475569] leading-relaxed mb-5">{evt.description}</p>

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
              <span className="font-mono-tabular text-[#0369A1] font-semibold">{occupancy}%</span>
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
                onClick={() => onRsvp(evt)}
                className="px-4 py-2 rounded-lg text-[13px] font-semibold transition-colors whitespace-nowrap bg-[#0284C7] text-white hover:bg-[#0369A1] disabled:opacity-50"
              >
                تسجيل الحضور
              </button>
            )}

            {isJoined && evt.status !== 'completed' && userUid && (
              <button
                type="button"
                disabled={submitting}
                onClick={() => onCancelRsvp(evt)}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-[#FECACA] text-xs font-semibold text-[#B91C1C] hover:bg-[#FEF2F2] whitespace-nowrap"
              >
                <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>إلغاء التسجيل</span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => onOpenRating(evt)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0369A1] hover:underline whitespace-nowrap"
          >
            <Star className="w-3.5 h-3.5" aria-hidden="true" />
            <span>تقييم وملاحظات</span>
          </button>
        </div>

        {canManageThis && (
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
                onClick={() => onQuickStatusUpdate(evt, st)}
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
        )}
      </div>
    </article>
  );
}
