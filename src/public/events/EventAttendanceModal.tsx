/**
 * بوابة الطلبة العامة · الفعاليات المفتوحة
 * أبرز الصادرات: EventAttendanceModal
 */
import {
  ArrowUpCircle,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Plus,
  Printer,
  QrCode,
  Star,
  X,
} from 'lucide-react';
import { Suspense, useState } from 'react';
import type {
  AcademicEvent,
  ActivitySession,
  EventGuestPass,
  EventRsvp,
} from '../../types/itsu';
import {
  buildSessionListWithLegacyFallback,
  computeParticipantAttendanceStats,
  isSessionAttended,
} from '../../utils/activities/activityGovernance';
import {
  buildFeedbackModerationCandidates,
  computeUnifiedWaitlistQueue,
  isWaitlistedGuestPass,
  isWaitlistedRsvp,
  type FeedbackModerationCandidate,
  type WaitlistEntryItem,
} from '../../utils/activities/eventEnhancements';
import { lazyWithRetry } from '../../utils/core/lazyWithRetry';
import type { QrScanOutcome } from '../../core/ui/QrAttendanceScanner';

const PrintableAttendanceModal = lazyWithRetry(() =>
  import('../../workspace/templates-print/PrintableAttendanceModal').then((m) => ({ default: m.PrintableAttendanceModal }))
);
const QrAttendanceScanner = lazyWithRetry(() =>
  import('../../core/ui/QrAttendanceScanner').then((m) => ({ default: m.QrAttendanceScanner }))
);

interface EventAttendanceModalProps {
  attendanceTarget: AcademicEvent | null;
  attendanceRsvps: EventRsvp[];
  attendanceGuestPasses?: EventGuestPass[];
  attendanceLoading: boolean;
  selectedSessionId: string | null;
  canModerateFeedback?: boolean;
  promotingId?: string | null;
  moderatingFeedbackId?: string | null;
  onSelectSessionId: (sessionId: string | null) => void;
  onAddInlineSession: (eventId: string, title: string, dateLabel?: string) => Promise<void>;
  onClose: () => void;
  onQrScanCode: (rawPayload: string) => Promise<QrScanOutcome>;
  onToggleAttendance: (rsvp: EventRsvp, sessionId?: string) => void;
  onToggleGuestPassAttendance?: (pass: EventGuestPass, sessionId?: string) => void;
  onPromoteWaitlistEntry?: (entry: WaitlistEntryItem) => void;
  onToggleFeedbackHighlight?: (candidate: FeedbackModerationCandidate) => void;
}

export function EventAttendanceModal({
  attendanceTarget,
  attendanceRsvps,
  attendanceGuestPasses = [],
  attendanceLoading,
  selectedSessionId,
  canModerateFeedback = false,
  promotingId = null,
  moderatingFeedbackId = null,
  onSelectSessionId,
  onAddInlineSession,
  onClose,
  onQrScanCode,
  onToggleAttendance,
  onToggleGuestPassAttendance,
  onPromoteWaitlistEntry,
  onToggleFeedbackHighlight,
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

  const confirmedRsvps = attendanceRsvps.filter((r) => !isWaitlistedRsvp(r));
  const confirmedGuestPasses = attendanceGuestPasses.filter(
    (p) => !isWaitlistedGuestPass(p) && p.status !== 'cancelled'
  );
  const waitlistQueue = computeUnifiedWaitlistQueue({
    rsvps: attendanceRsvps,
    guestPasses: attendanceGuestPasses,
  });
  const feedbackCandidates = buildFeedbackModerationCandidates({
    rsvps: attendanceRsvps,
    publishedHighlights: attendanceTarget.publicFeedbackHighlights,
  });

  const totalConfirmed = confirmedRsvps.length + confirmedGuestPasses.length;
  const presentCount =
    confirmedRsvps.filter((r) => isSessionAttended(r, effectiveSessionId ?? undefined)).length +
    confirmedGuestPasses.filter((p) => isSessionAttended(p, effectiveSessionId ?? undefined))
      .length;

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
                المقاعد المؤكدة: {totalConfirmed} · الحضور{' '}
                {activeSession ? `في (${activeSession.title})` : 'الفعلي'}: {presentCount}
                {waitlistQueue.length > 0 ? ` · قائمة الانتظار: ${waitlistQueue.length}` : ''}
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
              <Suspense
                fallback={
                  <div className="p-4 rounded-xl border border-[#E2E8F0] dark:border-[#203959] text-xs text-center text-[#64748B]">
                    جارٍ تجهيز ماسح QR...
                  </div>
                }
              >
                <QrAttendanceScanner
                  title={
                    activeSession
                      ? `تحضير بالكاميرا (QR) — ${activeSession.title}`
                      : 'تحضير الحضور بالكاميرا (QR)'
                  }
                  subtitle="امسح رمز QR على بطاقة العضوية أو تصريح رقم القيد لتسجيل حضور الطالب فوراً."
                  placeholder="ITSU-2026-0001 أو EVT-..."
                  onScanCode={onQrScanCode}
                />
              </Suspense>
            </div>
          )}

          {attendanceLoading ? (
            <div className="py-10 text-center text-xs text-[#475569] dark:text-[#94A3B8]">
              جارٍ تحميل كشف المسجلين...
            </div>
          ) : totalConfirmed === 0 && waitlistQueue.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#475569] dark:text-[#94A3B8]">
              لا يوجد طلبة مسجلون في هذه الفعالية حتى الآن.
            </div>
          ) : (
            <div className="overflow-y-auto space-y-3">
              {waitlistQueue.length > 0 && (
                <div className="border border-[#FDE68A] dark:border-[#784E14] rounded-lg overflow-hidden">
                  <div className="px-3.5 py-2 bg-[#FFFBEB] dark:bg-[#3A280A] border-b border-[#FDE68A] dark:border-[#784E14] flex items-center justify-between text-[11px] font-bold text-[#B45309] dark:text-[#FCD34D]">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>قائمة الانتظار (مرتّبة زمنياً)</span>
                    </span>
                    <span className="font-mono-tabular">{waitlistQueue.length}</span>
                  </div>
                  <div className="divide-y divide-[#FDE68A]/60 dark:divide-[#784E14]/50">
                    {waitlistQueue.map((entry) => (
                      <div key={`${entry.kind}-${entry.id}`} className="p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                        <div>
                          <div className="flex items-center gap-2 font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                            <span className="font-mono-tabular text-[#B45309] dark:text-[#FCD34D]">
                              #{entry.position}
                            </span>
                            <span>{entry.name}</span>
                          </div>
                          <div className="text-[11px] text-[#475569] dark:text-[#94A3B8] flex flex-wrap items-center gap-1.5 mt-0.5">
                            <span>{entry.kind === 'guest_pass' ? 'تسجيل برقم القيد' : 'حساب عضو'}</span>
                            {entry.kind === 'guest_pass' && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span dir="ltr" className="font-mono-tabular">{entry.studentId}</span>
                                <span aria-hidden="true">·</span>
                                <span>{entry.department}</span>
                              </>
                            )}
                          </div>
                        </div>
                        {onPromoteWaitlistEntry && (
                          <button
                            type="button"
                            disabled={promotingId === entry.id}
                            onClick={() => onPromoteWaitlistEntry(entry)}
                            className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#047857] text-white text-xs font-semibold hover:opacity-90 disabled:opacity-50 whitespace-nowrap"
                          >
                            <ArrowUpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>
                              {promotingId === entry.id ? 'جارٍ الترقية...' : 'ترقية لمقعد مؤكد'}
                            </span>
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {confirmedRsvps.length > 0 && (
                <div className="divide-y divide-[#E2E8F0] dark:divide-[#203959] border border-[#E2E8F0] dark:border-[#203959] rounded-lg">
                  {confirmedRsvps.map((rsvp) => {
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

              {confirmedGuestPasses.length > 0 && (
                <div className="border border-[#BAE6FD] dark:border-[#1D4B73] rounded-lg overflow-hidden">
                  <div className="px-3.5 py-2 bg-[#F0F9FF] dark:bg-[#0C2A44] border-b border-[#BAE6FD] dark:border-[#1D4B73] flex items-center justify-between text-[11px] font-bold text-[#0369A1] dark:text-[#7DD3FC]">
                    <span className="inline-flex items-center gap-1.5">
                      <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>تصاريح التسجيل السريع برقم القيد</span>
                    </span>
                    <span className="font-mono-tabular">{confirmedGuestPasses.length}</span>
                  </div>
                  <div className="divide-y divide-[#E2E8F0] dark:divide-[#203959]">
                    {confirmedGuestPasses.map((pass) => {
                      const attendedCurrent = isSessionAttended(
                        pass,
                        effectiveSessionId ?? undefined
                      );
                      const stats = computeParticipantAttendanceStats(pass, validSessions);
                      return (
                        <div key={pass.id} className="p-3.5 flex items-center justify-between gap-3 text-xs">
                          <div>
                            <div className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                              {pass.studentName}
                            </div>
                            <div className="text-[11px] text-[#475569] dark:text-[#94A3B8] flex flex-wrap items-center gap-2">
                              <span dir="ltr" className="font-mono-tabular font-semibold">
                                {pass.studentId}
                              </span>
                              <span>·</span>
                              <span>{pass.department}</span>
                              <span>·</span>
                              <span dir="ltr" className="font-mono-tabular">
                                {pass.passCode}
                              </span>
                              {validSessions.length > 0 && (
                                <span className="font-mono-tabular">
                                  ({stats.attendedSessionsCount}/{stats.totalSessionsCount})
                                </span>
                              )}
                            </div>
                          </div>
                          {onToggleGuestPassAttendance && (
                            <button
                              type="button"
                              onClick={() =>
                                onToggleGuestPassAttendance(pass, effectiveSessionId ?? undefined)
                              }
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                                attendedCurrent
                                  ? 'bg-[#ECFDF5] dark:bg-[#0A2E26] text-[#047857] dark:text-[#6EE7B7] border border-[#A7F3D0] dark:border-[#1A5247]'
                                  : 'bg-[#F8FAFC] dark:bg-[#102238] text-[#475569] dark:text-[#CBD5E1] border border-[#E2E8F0] dark:border-[#203959] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                              }`}
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{attendedCurrent ? 'حاضر (مؤكد)' : 'تسجيل حضور'}</span>
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {canModerateFeedback && onToggleFeedbackHighlight && feedbackCandidates.length > 0 && (
                <div className="border border-[#E2E8F0] dark:border-[#203959] rounded-lg overflow-hidden">
                  <div className="px-3.5 py-2 bg-[#F8FAFC] dark:bg-[#102238] border-b border-[#E2E8F0] dark:border-[#203959] flex items-center justify-between text-[11px] font-bold text-[#0F172A] dark:text-[#E2E8F0]">
                    <span className="inline-flex items-center gap-1.5">
                      <Star className="w-3.5 h-3.5 text-[#D97706] dark:text-[#FBBF24]" aria-hidden="true" />
                      <span>مراجعة ونشر مقتطفات التقييمات (بدون إظهار الأسماء)</span>
                    </span>
                    <span className="font-mono-tabular text-[#475569] dark:text-[#94A3B8]">
                      {(attendanceTarget.publicFeedbackHighlights ?? []).length} منشورة
                    </span>
                  </div>
                  <div className="divide-y divide-[#E2E8F0] dark:divide-[#203959]">
                    {feedbackCandidates.map((cand) => (
                      <div key={cand.id} className="p-3.5 flex items-start justify-between gap-3 text-xs">
                        <div className="space-y-1">
                          <div className="text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed">
                            «{cand.sanitizedComment}»
                          </div>
                          <div className="text-[11px] text-[#475569] dark:text-[#94A3B8] flex items-center gap-2">
                            <span className="font-mono-tabular font-semibold text-[#D97706] dark:text-[#FBBF24]">
                              {cand.rating}/5
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{cand.studentName} (يُخفى عن الزوار)</span>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={moderatingFeedbackId === cand.id}
                          onClick={() => onToggleFeedbackHighlight(cand)}
                          className={`min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold border whitespace-nowrap disabled:opacity-50 ${
                            cand.isPublished
                              ? 'bg-[#ECFDF5] dark:bg-[#0A2E26] text-[#047857] dark:text-[#6EE7B7] border-[#A7F3D0] dark:border-[#1A5247]'
                              : 'bg-white dark:bg-[#102238] text-[#475569] dark:text-[#CBD5E1] border-[#CBD5E1] dark:border-[#244166]'
                          }`}
                        >
                          {cand.isPublished ? (
                            <>
                              <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>إخفاء من العام</span>
                            </>
                          ) : (
                            <>
                              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>اعتماد ونشر</span>
                            </>
                          )}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {showPrintModal && (
        <Suspense fallback={null}>
          <PrintableAttendanceModal
            open={showPrintModal}
            title={attendanceTarget.title}
            subtitle={`كشف حضور فعالية (${attendanceTarget.category})`}
            committeeName={attendanceTarget.committeeName}
            dateLabel={attendanceTarget.dateLabel}
            location={attendanceTarget.location}
            directorName={attendanceTarget.directorName}
            sessions={validSessions}
            participants={[
              ...confirmedRsvps.map((r) => ({
                name: r.studentName,
                academicId: r.uid,
                attended: r.attended,
                attendanceBySession: r.attendanceBySession,
              })),
              ...confirmedGuestPasses.map((p) => ({
                name: p.studentName,
                academicId: p.studentId,
                cardCode: p.passCode,
                contact: p.department,
                attended: p.attended,
                attendanceBySession: p.attendanceBySession,
              })),
            ]}
            onClose={() => setShowPrintModal(false)}
          />
        </Suspense>
      )}
    </>
  );
}
