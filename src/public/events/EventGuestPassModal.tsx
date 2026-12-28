/**
 * بوابة الطلبة العامة · الفعاليات المفتوحة
 * أبرز الصادرات: EventGuestPassModal
 */
import {
  CalendarPlus,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Printer,
  QrCode,
  Search,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { lookupEventGuestPass, registerEventGuestPass } from '../../core/services/itsuService';
import type { AcademicEvent, DepartmentName, EventGuestPass } from '../../types/itsu';
import { formatFirestoreUiError } from '../../utils/core/errorMessages';
import { downloadEventIcs, isEventFull } from '../../utils/activities/eventEnhancements';
import { parseFlexibleActivityDate } from '../../utils/activities/portalCalendar';
import { downloadEventPassPng, triggerIsolatedPrint } from '../../utils/media/printSystem';
import { buildEventPassQrPayload } from '../../utils/activities/qrAttendance';
import { eventGuestPassSchema, getFirstZodErrorMessage } from '../../utils/core/schemas';
import { QrCodeSvg } from '../../core/ui/ItsuBrand';
import { useToast } from '../../core/ui/ToastProvider';

interface EventGuestPassModalProps {
  event: AcademicEvent | null;
  departments: string[];
  onClose: () => void;
}

export function EventGuestPassModal({
  event,
  departments,
  onClose,
}: EventGuestPassModalProps) {
  const toast = useToast();
  const [mode, setMode] = useState<'register' | 'lookup'>('register');
  const [studentName, setStudentName] = useState('');
  const [studentId, setStudentId] = useState('');
  const [department, setDepartment] = useState(departments[0] ?? 'الاتجاه العام');
  const [lookupStudentId, setLookupStudentId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [issuedPass, setIssuedPass] = useState<EventGuestPass | null>(null);
  const [alreadyExisted, setAlreadyExisted] = useState(false);
  const passCardRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!event) return;
    setMode('register');
    setStudentName('');
    setStudentId('');
    setDepartment(departments[0] ?? 'الاتجاه العام');
    setLookupStudentId('');
    setErrorMessage(null);
    setIssuedPass(null);
    setAlreadyExisted(false);
  }, [event, departments]);

  if (!event) return null;

  const isFull = isEventFull(event);
  const canExportIcs = parseFlexibleActivityDate(event.dateLabel) !== null;

  const handleRegisterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const parsed = eventGuestPassSchema.safeParse({
      studentId,
      studentName,
      department,
    });
    if (!parsed.success) {
      setErrorMessage(getFirstZodErrorMessage(parsed.error));
      return;
    }

    setSubmitting(true);
    try {
      const res = await registerEventGuestPass({
        event,
        studentId: parsed.data.studentId,
        studentName: parsed.data.studentName,
        department: parsed.data.department as DepartmentName,
      });
      setIssuedPass(res.pass);
      setAlreadyExisted(res.alreadyExisted);
      const isWaitlisted = res.pass.status === 'waitlisted';
      toast.success(
        res.alreadyExisted
          ? isWaitlisted
            ? 'طلبك موجود في قائمة الانتظار'
            : 'تم استرجاع تصريح الحضور المسجل مسبقاً'
          : isWaitlisted
            ? 'تم تسجيلك في قائمة الانتظار بنجاح'
            : 'تم إصدار تصريح الحضور السريع بنجاح',
        res.pass.passCode
      );
    } catch (err) {
      setErrorMessage(
        formatFirestoreUiError(err, 'تعذر إتمام التسجيل السريع في هذه الفعالية.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleLookupSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    const trimmedSid = lookupStudentId.trim();
    if (trimmedSid.length < 4) {
      setErrorMessage('يرجى إدخال رقم قيد صحيح (4 خانات على الأقل).');
      return;
    }
    setSubmitting(true);
    try {
      const found = await lookupEventGuestPass(event.id, trimmedSid);
      if (!found) {
        setErrorMessage('لم يُعثر على تصريح حضور مسجل بهذا الرقم في هذه الفعالية.');
        return;
      }
      setIssuedPass(found);
      setAlreadyExisted(true);
    } catch (err) {
      setErrorMessage(formatFirestoreUiError(err, 'تعذر البحث عن التصريح.'));
    } finally {
      setSubmitting(false);
    }
  };

  const copyPassCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      toast.success('تم نسخ رمز التصريح', code);
    } catch {
      toast.info('رمز التصريح', code);
    }
  };

  const isIssuedWaitlisted = issuedPass?.status === 'waitlisted';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#0F172A]/55 dark:bg-[#020617]/80 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guest-pass-modal-title"
      onClick={onClose}
    >
      <div
        className="itsu-sheet-enter bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-t-2xl sm:rounded-xl max-w-lg w-full max-h-[90dvh] overflow-y-auto p-5 sm:p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:pb-6 shadow-xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="w-10 h-1 rounded-full bg-[#CBD5E1] dark:bg-[#334155] mx-auto -mt-1.5 sm:hidden"
          aria-hidden="true"
        />

        <div className="flex items-start justify-between gap-3 border-b border-[#E2E8F0] dark:border-[#203959] pb-3.5">
          <div>
            <h3
              id="guest-pass-modal-title"
              className="font-display text-base sm:text-lg font-extrabold text-[#0F172A] dark:text-[#F1F5F9]"
            >
              {isFull ? 'قائمة الانتظار برقم القيد' : 'التسجيل السريع برقم القيد'}
            </h3>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-0.5">
              {event.title} · {event.dateLabel}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة التسجيل السريع"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#475569] dark:text-[#94A3B8] hover:bg-[#F8FAFC] dark:hover:bg-[#132944]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {issuedPass ? (
          <div className="space-y-4">
            {isIssuedWaitlisted ? (
              <div className="p-3.5 rounded-lg bg-[#FFFBEB] dark:bg-[#3A280A] border border-[#FDE68A] dark:border-[#784E14] text-xs text-[#B45309] dark:text-[#FCD34D] flex items-start gap-2 font-semibold leading-relaxed">
                <Clock className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  {alreadyExisted
                    ? 'طلبك ما زال في قائمة الانتظار. يمكنك إعادة الاستعلام برقم القيد لاحقاً للتحقق من الترقية لمقعد مؤكد.'
                    : 'تم تسجيلك في قائمة الانتظار بنجاح. عند توفر مقعد سيقوم المنظم بترقية طلبك، ويمكنك التحقق عبر تبويب «استعلام برقم القيد».'}
                </span>
              </div>
            ) : (
              <div className="p-3.5 rounded-lg bg-[#ECFDF5] dark:bg-[#0A2E26] border border-[#A7F3D0] dark:border-[#1A5247] text-xs text-[#047857] dark:text-[#6EE7B7] flex items-center gap-2 font-semibold">
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {alreadyExisted
                    ? 'هذا التصريح مسجل مسبقاً ومعتمد للتحضير المباشر عبر QR.'
                    : 'تم إصدار تصريح الحضور الرقمي بنجاح؛ احتفظ برمز QR لإبرازه عند الدخول.'}
                </span>
              </div>
            )}

            <div
              ref={passCardRef}
              className="itsu-keep-light p-4 sm:p-5 rounded-xl bg-[#F8FAFC] dark:bg-[#102238] border border-[#CBD5E1] dark:border-[#244166] flex flex-col sm:flex-row items-center gap-4"
            >
              {!isIssuedWaitlisted ? (
                <QrCodeSvg
                  value={buildEventPassQrPayload(issuedPass.id, issuedPass.studentId)}
                  size={112}
                />
              ) : (
                <div className="w-24 h-24 rounded-xl bg-[#FFFBEB] dark:bg-[#3A280A] border border-[#FDE68A] dark:border-[#784E14] flex flex-col items-center justify-center text-[#B45309] dark:text-[#FCD34D] shrink-0">
                  <Clock className="w-7 h-7 mb-1" aria-hidden="true" />
                  <span className="text-[11px] font-bold">قائمة انتظار</span>
                </div>
              )}
              <div className="flex-1 text-center sm:text-right space-y-1.5 text-xs">
                <div className="font-display text-base font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
                  {issuedPass.studentName}
                </div>
                <div className="text-[#475569] dark:text-[#CBD5E1]">
                  رقم القيد:{' '}
                  <span dir="ltr" className="font-mono-tabular font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    {issuedPass.studentId}
                  </span>
                </div>
                <div className="text-[#475569] dark:text-[#CBD5E1]">
                  القسم: <strong className="text-[#0F172A] dark:text-[#F1F5F9]">{issuedPass.department}</strong>
                </div>
                <div className="pt-1 flex flex-wrap items-center justify-center sm:justify-start gap-2 print:hidden">
                  <span
                    dir="ltr"
                    className="px-2.5 py-1 rounded-md bg-[#0F172A] dark:bg-[#162C46] text-white font-mono-tabular text-[11px] font-bold"
                  >
                    {issuedPass.passCode}
                  </span>
                  <button
                    type="button"
                    onClick={() => void copyPassCode(issuedPass.passCode)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#CBD5E1] dark:border-[#244166] bg-white dark:bg-[#0D1A2C] text-[11px] font-semibold text-[#0369A1] dark:text-[#38BDF8]"
                  >
                    <Copy className="w-3 h-3" aria-hidden="true" />
                    <span>نسخ الرمز</span>
                  </button>
                  {canExportIcs && (
                    <button
                      type="button"
                      onClick={() => {
                        const ok = downloadEventIcs(event);
                        if (ok) toast.success('تم تجهيز ملف التقويم (.ics)', event.title);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#A7F3D0] dark:border-[#1A5247] bg-[#ECFDF5] dark:bg-[#0A2E26] text-[11px] font-semibold text-[#047857] dark:text-[#6EE7B7]"
                    >
                      <CalendarPlus className="w-3 h-3" aria-hidden="true" />
                      <span>أضف للتقويم</span>
                    </button>
                  )}
                  {!isIssuedWaitlisted && (
                    <>
                      <button
                        type="button"
                        onClick={async () => {
                          const qrSvg = passCardRef.current?.querySelector('svg') as SVGSVGElement | null;
                          await downloadEventPassPng({
                            filename: `ITSU-Pass-${issuedPass.passCode}`,
                            eventTitle: event.title,
                            dateLabel: event.dateLabel,
                            studentName: issuedPass.studentName,
                            studentId: issuedPass.studentId,
                            department: issuedPass.department,
                            passCode: issuedPass.passCode,
                            qrSvgElement: qrSvg,
                          });
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#047857] text-white text-[11px] font-semibold"
                      >
                        <Download className="w-3 h-3" aria-hidden="true" />
                        <span>حفظ PNG</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => triggerIsolatedPrint(passCardRef.current, 'a5-landscape')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#0F172A] text-white text-[11px] font-semibold"
                      >
                        <Printer className="w-3 h-3" aria-hidden="true" />
                        <span>طباعة</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setIssuedPass(null);
                  setErrorMessage(null);
                }}
                className="px-3.5 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#244166] text-xs font-semibold text-[#475569] dark:text-[#CBD5E1]"
              >
                تسجيل طالب آخر
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg itsu-btn-sovereign-gradient text-xs font-bold"
              >
                تم وإغلاق
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-[#F1F5F9] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959]">
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setErrorMessage(null);
                }}
                className={`py-2 px-3 rounded-md text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all ${
                  mode === 'register'
                    ? 'bg-white dark:bg-[#162C46] text-[#0F172A] dark:text-[#F1F5F9] shadow-sm'
                    : 'text-[#475569] dark:text-[#94A3B8]'
                }`}
              >
                {isFull ? (
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{isFull ? 'تسجيل في الانتظار' : 'تسجيل فوري جديد'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('lookup');
                  setErrorMessage(null);
                }}
                className={`py-2 px-3 rounded-md text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all ${
                  mode === 'lookup'
                    ? 'bg-white dark:bg-[#162C46] text-[#0F172A] dark:text-[#F1F5F9] shadow-sm'
                    : 'text-[#475569] dark:text-[#94A3B8]'
                }`}
              >
                <Search className="w-3.5 h-3.5" aria-hidden="true" />
                <span>استعلام برقم القيد</span>
              </button>
            </div>

            {isFull && mode === 'register' && (
              <div className="p-3 rounded-lg bg-[#FFFBEB] dark:bg-[#3A280A] border border-[#FDE68A] dark:border-[#784E14] text-xs text-[#B45309] dark:text-[#FCD34D] leading-relaxed">
                اكتملت المقاعد المؤكدة حالياً؛ سيُضاف طلبك تلقائياً إلى <strong>قائمة الانتظار</strong>، وعند توفر مقعد سيقوم المنظم بترقيته.
              </div>
            )}

            {errorMessage && (
              <div
                role="alert"
                className="p-3 rounded-lg bg-[#FEF2F2] dark:bg-[#3A1219] border border-[#FECACA] dark:border-[#7F1D1D] text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5]"
              >
                {errorMessage}
              </div>
            )}

            {mode === 'register' ? (
              <form onSubmit={handleRegisterSubmit} noValidate className="space-y-3.5">
                <div>
                  <label
                    htmlFor="guest-pass-name"
                    className="block text-xs font-bold text-[#0F172A] dark:text-[#E2E8F0] mb-1"
                  >
                    الاسم الكامل للطالب *
                  </label>
                  <input
                    id="guest-pass-name"
                    type="text"
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder="مثال: محمد علي سالم المبروك"
                    className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#244166] bg-white dark:bg-[#102238] text-xs text-[#0F172A] dark:text-[#F1F5F9]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="guest-pass-sid"
                      className="block text-xs font-bold text-[#0F172A] dark:text-[#E2E8F0] mb-1"
                    >
                      رقم القيد الجامعي *
                    </label>
                    <input
                      id="guest-pass-sid"
                      type="text"
                      dir="ltr"
                      value={studentId}
                      onChange={(e) => setStudentId(e.target.value)}
                      placeholder="20240155"
                      className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#244166] bg-white dark:bg-[#102238] text-xs font-mono-tabular text-[#0F172A] dark:text-[#F1F5F9]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="guest-pass-dept"
                      className="block text-xs font-bold text-[#0F172A] dark:text-[#E2E8F0] mb-1"
                    >
                      القسم العلمي *
                    </label>
                    <select
                      id="guest-pass-dept"
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#244166] bg-white dark:bg-[#102238] text-xs text-[#0F172A] dark:text-[#F1F5F9]"
                    >
                      {departments.map((dept) => (
                        <option key={dept} value={dept}>
                          {dept}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <p className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                  {isFull
                    ? 'يتيح لك هذا النموذج حجز دورك في قائمة الانتظار دون الحاجة لإنشاء حساب عضوية مسبق.'
                    : 'يتيح لك هذا النموذج الحصول على تصريح حضور فوري برمز QR دون الحاجة لإنشاء حساب عضوية مسبق.'}
                </p>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E2E8F0] dark:border-[#203959]">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-3.5 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#244166] text-xs font-semibold text-[#475569] dark:text-[#94A3B8]"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-2 rounded-lg itsu-btn-growth-gradient text-xs font-bold disabled:opacity-60"
                  >
                    {submitting
                      ? 'جارٍ التسجيل...'
                      : isFull
                        ? 'الانضمام لقائمة الانتظار'
                        : 'إصدار تصريح الحضور'}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleLookupSubmit} noValidate className="space-y-3.5">
                <div>
                  <label
                    htmlFor="guest-pass-lookup-sid"
                    className="block text-xs font-bold text-[#0F172A] dark:text-[#E2E8F0] mb-1"
                  >
                    رقم القيد الجامعي *
                  </label>
                  <input
                    id="guest-pass-lookup-sid"
                    type="text"
                    dir="ltr"
                    value={lookupStudentId}
                    onChange={(e) => setLookupStudentId(e.target.value)}
                    placeholder="أدخل رقم القيد لعرض التصريح"
                    className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#244166] bg-white dark:bg-[#102238] text-xs font-mono-tabular text-[#0F172A] dark:text-[#F1F5F9]"
                  />
                </div>
                <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E2E8F0] dark:border-[#203959]">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-3.5 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#244166] text-xs font-semibold text-[#475569] dark:text-[#94A3B8]"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-2 rounded-lg itsu-btn-sovereign-gradient text-xs font-bold disabled:opacity-60"
                  >
                    {submitting ? 'جارٍ البحث...' : 'عرض التصريح'}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
