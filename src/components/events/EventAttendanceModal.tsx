import { CheckCircle2, Plus, Printer, X } from 'lucide-react';
import { useState } from 'react';
import type { AcademicEvent, ActivitySession, EventRsvp } from '../../types/itsu';
import {
  buildSessionListWithLegacyFallback,
  computeParticipantAttendanceStats,
  isSessionAttended,
} from '../../utils/activityGovernance';
import { PrintableAttendanceModal } from '../PrintableAttendanceModal';
import { QrAttendanceScanner, type QrScanOutcome } from '../QrAttendanceScanner';

interface EventAttendanceModalProps {
  attendanceTarget: AcademicEvent | null;
  attendanceRsvps: EventRsvp[];
  attendanceLoading: boolean;
  selectedSessionId: string | null;
  onSelectSessionId: (sessionId: string | null) => void;
  onAddInlineSession: (eventId: string, title: string, dateLabel?: string) => Promise<void>;
  onClose: () => void;
  onQrScanCode: (rawPayload: string) => Promise<QrScanOutcome>;
  onToggleAttendance: (rsvp: EventRsvp, sessionId?: string) => void;
}

export function EventAttendanceModal({
  attendanceTarget,
  attendanceRsvps,
  attendanceLoading,
  selectedSessionId,
  onSelectSessionId,
  onAddInlineSession,
  onClose,
  onQrScanCode,
  onToggleAttendance,
}: EventAttendanceModalProps) {
  const [showAddSession, setShowAddSession] = useState(false);
  const [newSessionTitle, setNewSessionTitle] = useState('');
  const [newSessionDate, setNewSessionDate] = useState('');
  const [savingSession, setSavingSession] = useState(false);
  const [showPrintModal, setShowPrintModal] = useState(false);

  if (!attendanceTarget) return null;

  const validSessions: ActivitySession[] = buildSessionListWithLegacyFallback(
    attendanceTarget.sessions
  );
  const effectiveSessionId =
    selectedSessionId && validSessions.some((s) => s.id === selectedSessionId)
      ? selectedSessionId
      : validSessions[0]?.id ?? null;

  const activeSession = effectiveSessionId
    ? validSessions.find((s) => s.id === effectiveSessionId) ?? null
    : null;

  const presentCount = attendanceRsvps.filter((r) =>
    isSessionAttended(r, effectiveSessionId ?? undefined)
  ).length;

  const handleSaveInlineSession = async () => {
    if (!newSessionTitle.trim()) return;
    setSavingSession(true);
    try {
      await onAddInlineSession(
        attendanceTarget.id,
        newSessionTitle.trim(),
        newSessionDate.trim() || undefined
      );
      setNewSessionTitle('');
      setNewSessionDate('');
      setShowAddSession(false);
    } finally {
      setSavingSession(false);
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#0F172A]/45 dark:bg-[#020617]/75"
        role="dialog"
        aria-modal="true"
        aria-labelledby="attendance-modal-title"
        onClick={onClose}
      >
        <div
          className="itsu-sheet-enter bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-t-2xl sm:rounded-xl sm:max-w-2xl w-full p-5 sm:p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:pb-6 space-y-4 shadow-xl max-h-[88dvh] flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="w-10 h-1 rounded-full bg-[#CBD5E1] dark:bg-[#334155] mx-auto -mt-1.5 sm:hidden shrink-0" aria-hidden="true" />
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E2E8F0] dark:border-[#203959] pb-3.5 shrink-0">
            <div>
              <h3 id="attendance-modal-title" className="font-display text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                كشف حضور فعالية: {attendanceTarget.title}
              </h3>
              <p className="text-xs text-[#475569] dark:text-[#94A3B8] font-mono-tabular">
                إجمالي المسجلين: {attendanceRsvps.length} · الحضور{' '}
                {activeSession ? `في (${activeSession.title})` : 'الفعلي'}: {presentCount}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowPrintModal(true)}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#244166] bg-[#F8FAFC] dark:bg-[#102238] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#0284C7]"
              >
                <Printer className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
                <span>تصدير وطباعة الكشف</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#475569] dark:text-[#94A3B8] hover:bg-[#F8FAFC] dark:hover:bg-[#132944]"
                aria-label="إغلاق كشف الحضور"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="space-y-2 shrink-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {validSessions.length > 0 ? (
                  validSessions.map((sess) => {
                    const active = effectiveSessionId === sess.id;
                    return (
                      <button
                        key={sess.id}
                        type="button"
                        onClick={() => onSelectSessionId(sess.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                          active
                            ? 'bg-[#0284C7] text-white border-[#0284C7]'
                            : 'bg-[#F8FAFC] dark:bg-[#102238] text-[#475569] dark:text-[#CBD5E1] border-[#E2E8F0] dark:border-[#244166]'
                        }`}
                      >
                        {sess.title}
                        {sess.dateLabel ? ` (${sess.dateLabel})` : ''}
                      </button>
                    );
                  })
                ) : (
                  <span className="text-[11px] font-medium text-[#475569] dark:text-[#94A3B8]">
                    التحضير القياسي للفعالية (جلسة واحدة)
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => setShowAddSession((prev) => !prev)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#BAE6FD] dark:border-[#1E496D] text-[11px] font-semibold text-[#0369A1] dark:text-[#7DD3FC] hover:bg-[#F0F9FF] dark:hover:bg-[#0C263B]"
              >
                <Plus className="w-3 h-3" aria-hidden="true" />
                <span>إضافة جلسة للتحضير</span>
              </button>
            </div>

            {showAddSession && (
              <div className="flex flex-col sm:flex-row gap-2 p-2.5 rounded-lg bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#244166]">
                <input
                  type="text"
                  value={newSessionTitle}
                  onChange={(e) => setNewSessionTitle(e.target.value)}
                  placeholder="اسم الجلسة (مثال: الجلسة المسائية)"
                  className="flex-1 rounded-lg border border-[#CBD5E1] dark:border-[#244166] bg-white dark:bg-[#0B1120] px-2.5 py-1.5 text-xs"
                />
                <input
                  type="text"
                  value={newSessionDate}
                  onChange={(e) => setNewSessionDate(e.target.value)}
                  placeholder="التاريخ / الساعة (اختياري)"
                  className="sm:w-36 rounded-lg border border-[#CBD5E1] dark:border-[#244166] bg-white dark:bg-[#0B1120] px-2.5 py-1.5 text-xs"
                />
                <button
                  type="button"
                  disabled={savingSession || !newSessionTitle.trim()}
                  onClick={() => void handleSaveInlineSession()}
                  className="px-3 py-1.5 rounded-lg bg-[#047857] text-white text-xs font-semibold disabled:opacity-50"
                >
                  {savingSession ? 'جارٍ الحفظ...' : 'حفظ الجلسة'}
                </button>
              </div>
            )}
          </div>

          {!attendanceLoading && (
            <div className="shrink-0">
              <QrAttendanceScanner
                title={
                  activeSession
                    ? `تحضير بالكاميرا (QR) — ${activeSession.title}`
                    : 'تحضير الحضور بالكاميرا (QR)'
                }
                subtitle="امسح رمز QR على بطاقة العضوية لتسجيل حضور الطالب في هذه الجلسة فوراً."
                placeholder="ITSU-2026-0001 أو اسم الطالب"
                onScanCode={onQrScanCode}
              />
            </div>
          )}

          {attendanceLoading ? (
            <div className="py-10 text-center text-xs text-[#475569] dark:text-[#94A3B8]">
              جارٍ تحميل كشف المسجلين...
            </div>
          ) : attendanceRsvps.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#475569] dark:text-[#94A3B8]">
              لا يوجد طلبة مسجلون في هذه الفعالية حتى الآن.
            </div>
          ) : (
            <div className="overflow-y-auto divide-y divide-[#E2E8F0] dark:divide-[#203959] border border-[#E2E8F0] dark:border-[#203959] rounded-lg">
              {attendanceRsvps.map((rsvp) => {
                const attendedCurrent = isSessionAttended(
                  rsvp,
                  effectiveSessionId ?? undefined
                );
                const stats = computeParticipantAttendanceStats(rsvp, validSessions);
                return (
                  <div key={rsvp.uid} className="p-3.5 flex items-center justify-between gap-3 text-xs">
                    <div>
                      <div className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                        {rsvp.studentName}
                      </div>
                      <div className="text-[11px] text-[#475569] dark:text-[#94A3B8] flex flex-wrap items-center gap-2">
                        {validSessions.length > 0 && (
                          <span className="font-mono-tabular">
                            الحضور: {stats.attendedSessionsCount}/{stats.totalSessionsCount} ({stats.ratePercent}%)
                          </span>
                        )}
                        {typeof rsvp.rating === 'number' && (
                          <span>
                            التقييم: <span className="font-mono-tabular font-bold">{rsvp.rating}/5</span>
                            {rsvp.feedback ? ` · ${rsvp.feedback}` : ''}
                          </span>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleAttendance(rsvp, effectiveSessionId ?? undefined)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                        attendedCurrent
                          ? 'bg-[#ECFDF5] dark:bg-[#0A2E26] text-[#047857] dark:text-[#6EE7B7] border border-[#A7F3D0] dark:border-[#1A5247]'
                          : 'bg-[#F8FAFC] dark:bg-[#102238] text-[#475569] dark:text-[#CBD5E1] border border-[#E2E8F0] dark:border-[#203959] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{attendedCurrent ? 'حاضر (مؤكد)' : 'تسجيل حضور'}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <PrintableAttendanceModal
        open={showPrintModal}
        title={attendanceTarget.title}
        subtitle={`كشف حضور فعالية (${attendanceTarget.category})`}
        committeeName={attendanceTarget.committeeName}
        dateLabel={attendanceTarget.dateLabel}
        location={attendanceTarget.location}
        directorName={attendanceTarget.directorName}
        sessions={validSessions}
        participants={attendanceRsvps.map((r) => ({
          name: r.studentName,
          academicId: r.uid,
          attended: r.attended,
          attendanceBySession: r.attendanceBySession,
        }))}
        onClose={() => setShowPrintModal(false)}
      />
    </>
  );
}
