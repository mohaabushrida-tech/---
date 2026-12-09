import { CheckCircle2, X } from 'lucide-react';
import type { AcademicEvent, EventRsvp } from '../../types/itsu';
import { QrAttendanceScanner, type QrScanOutcome } from '../QrAttendanceScanner';

interface EventAttendanceModalProps {
  attendanceTarget: AcademicEvent | null;
  attendanceRsvps: EventRsvp[];
  attendanceLoading: boolean;
  onClose: () => void;
  onQrScanCode: (rawPayload: string) => Promise<QrScanOutcome>;
  onToggleAttendance: (rsvp: EventRsvp) => void;
}

export function EventAttendanceModal({
  attendanceTarget,
  attendanceRsvps,
  attendanceLoading,
  onClose,
  onQrScanCode,
  onToggleAttendance,
}: EventAttendanceModalProps) {
  if (!attendanceTarget) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#0F172A]/45"
      role="dialog"
      aria-modal="true"
      aria-labelledby="attendance-modal-title"
      onClick={onClose}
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
            onClick={onClose}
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
              onScanCode={onQrScanCode}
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
                  onClick={() => onToggleAttendance(rsvp)}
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
  );
}
