/**
 * بوابة الطلبة العامة · المبادرات والدورات التدريبية
 * أبرز الصادرات: InitiativeCertificateModal
 */
import { Award, CheckCircle2, Download, ExternalLink, Printer, X } from 'lucide-react';
import { useRef } from 'react';
import type { Initiative } from '../../types/itsu';
import { computeParticipantAttendanceStats } from '../../utils/activities/activityGovernance';
import { buildCardVerificationQrUrl } from '../../utils/media/cardVerification';
import { triggerDownloadBlob, triggerIsolatedPrint } from '../../utils/media/printSystem';
import { ItsuLogo, ItsuMark, QrCodeSvg } from '../../core/ui/ItsuBrand';
import type { UnifiedPassRecord } from './initiativeHelpers';

interface InitiativeCertificateModalProps {
  open: boolean;
  record: UnifiedPassRecord | null;
  initiative: Initiative | null;
  onClose: () => void;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function InitiativeCertificateModal({
  open,
  record,
  initiative,
  onClose,
}: InitiativeCertificateModalProps) {
  const sheetRef = useRef<HTMLDivElement | null>(null);
  if (!open || !record) return null;

  const stats = computeParticipantAttendanceStats(record, initiative?.sessions);
  const hasVerifiedCode = Boolean(record.certificateCode?.trim());
  const codeDisplay = record.certificateCode?.trim() || record.participantCardNumber;
  const issuedDate = (record.certificateIssuedAt || record.promotedAt || new Date().toISOString()).slice(
    0,
    10
  );
  const qrPayload = hasVerifiedCode
    ? buildCardVerificationQrUrl(codeDisplay)
    : `ITSU-INI:${record.participantCardNumber}:${record.initiativeId}`;
  const verifyUrl = hasVerifiedCode ? buildCardVerificationQrUrl(codeDisplay) : null;

  const handlePrint = () => {
    if (!sheetRef.current) return;
    triggerIsolatedPrint(sheetRef.current, 'a4-landscape');
  };

  const handleDownloadHtml = () => {
    const safeName =
      `${record.initiativeId}_${record.studentId}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48) ||
      'certificate';
    const html = `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>شهادة مشاركة — ${escapeHtml(record.applicantName)}</title>
<style>
  body { margin: 0; padding: 24px; background: #F1F5F9; font-family: system-ui, -apple-system, "Segoe UI", Tahoma, Arial, sans-serif; color: #0F172A; }
  .sheet { max-width: 920px; margin: 0 auto; background: #FFFFFF; border: 3px solid #0B3A5E; border-radius: 16px; padding: 48px 56px; text-align: center; box-shadow: 0 12px 32px rgba(15,23,42,.08); }
  .kicker { color: #0369A1; font-size: 13px; font-weight: 700; letter-spacing: .04em; }
  h1 { font-size: 32px; margin: 12px 0 8px; color: #0B3A5E; }
  .name { font-size: 28px; font-weight: 800; margin: 20px 0 10px; color: #0F172A; border-bottom: 2px solid #0284C7; display: inline-block; padding: 0 24px 8px; }
  .desc { font-size: 16px; line-height: 1.9; color: #334155; max-width: 680px; margin: 14px auto; }
  .meta { display: flex; justify-content: space-between; align-items: center; margin-top: 36px; padding-top: 20px; border-top: 1px solid #CBD5E1; font-size: 12px; color: #475569; text-align: right; }
  .code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-weight: 700; color: #0369A1; direction: ltr; display: inline-block; }
  @media print { body { background: #FFF; padding: 0; } .sheet { box-shadow: none; border-radius: 0; } }
</style>
</head>
<body>
  <div class="sheet">
    <div class="kicker">اتحاد طلبة كلية تقنية المعلومات · ITSU</div>
    <h1>شهادة حضور وإتمام مشاركة</h1>
    <p class="desc">يشهد اتحاد طلبة كلية تقنية المعلومات بأن الطالب/ة:</p>
    <div class="name">${escapeHtml(record.applicantName)}</div>
    <p class="desc">
      صاحب/ة رقم القيد <strong class="code">${escapeHtml(record.studentId)}</strong>،
      قد استوفى حضور ${escapeHtml(initiative?.category ?? 'المبادرة')}:
      <strong>«${escapeHtml(record.initiativeTitle)}»</strong>
      ${initiative?.committeeName ? `بتنظيم ${escapeHtml(initiative.committeeName)}` : ''}
      ${stats.totalSessionsCount > 1 ? ` (حضور ${stats.attendedSessionsCount} من ${stats.totalSessionsCount} جلسات)` : ''}.
    </p>
    <div class="meta">
      <div>
        <div>تاريخ الإصدار: <span class="code">${escapeHtml(issuedDate)}</span></div>
        <div>${hasVerifiedCode ? 'رمز التحقق الرسمي' : 'رقم مرجع البطاقة'}: <span class="code">${escapeHtml(codeDisplay)}</span></div>
      </div>
      <div>${hasVerifiedCode ? 'معتمدة وقابلة للتحقق عبر بوابة الاتحاد' : 'إثبات حضور إلكتروني صادر من سجل المبادرة'}</div>
    </div>
  </div>
</body>
</html>`;
    triggerDownloadBlob(
      `itsu-cert-${safeName}.html`,
      new Blob([html], { type: 'text/html;charset=utf-8' })
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ini-cert-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl rounded-2xl bg-white dark:bg-[#0E1C2F] border border-[#CBD5E1] dark:border-[#244166] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[#E2E8F0] dark:border-[#203959]">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-[#047857] dark:text-[#34D399]" aria-hidden="true" />
            <h2
              id="ini-cert-modal-title"
              className="font-display text-base font-extrabold text-[#0F172A] dark:text-[#F1F5F9]"
            >
              شهادة حضور وإتمام المبادرة
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة الشهادة"
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-[#475569] dark:text-[#94A3B8] hover:bg-[#F1F5F9] dark:hover:bg-[#13253E]"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          <div
            ref={sheetRef}
            className="relative overflow-hidden rounded-xl border-2 border-[#0B3A5E] dark:border-[#38BDF8]/60 bg-gradient-to-br from-[#F8FBFF] via-white to-[#ECFDF5] dark:from-[#0C1D33] dark:via-[#0E1C2F] dark:to-[#0A2521] p-6 sm:p-10 text-center space-y-5"
          >
            <div
              className="pointer-events-none absolute -bottom-6 -left-6 opacity-[0.06]"
              aria-hidden="true"
            >
              <ItsuMark className="w-36 h-36" />
            </div>

            <div className="relative flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] dark:border-[#203959] pb-4">
              <ItsuLogo variant="horizontal" theme="dark" />
              <div className="text-left text-[11px] font-semibold text-[#047857] dark:text-[#34D399] inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{hasVerifiedCode ? 'شهادة موثقة برمز رسمي' : 'حضور معتمد'}</span>
              </div>
            </div>

            <div className="relative space-y-2 pt-2">
              <div className="text-xs font-bold text-[#0369A1] dark:text-[#7DD3FC]">
                اتحاد طلبة كلية تقنية المعلومات · ITSU
              </div>
              <h3 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0B3A5E] dark:text-[#F1F5F9]">
                شهادة حضور وإتمام مشاركة
              </h3>
              <p className="text-xs sm:text-sm text-[#475569] dark:text-[#CBD5E1]">
                يشهد الاتحاد بأن الطالب/ة قد استوفى متطلبات الحضور في النشاط الموضح أدناه:
              </p>
            </div>

            <div className="relative py-2">
              <div className="inline-block border-b-2 border-[#0284C7] dark:border-[#38BDF8] px-6 pb-2 font-display text-xl sm:text-2xl font-extrabold text-[#0F172A] dark:text-white">
                {record.applicantName}
              </div>
              <div className="mt-2 font-mono-tabular text-xs text-[#475569] dark:text-[#94A3B8]">
                رقم القيد: {record.studentId}
              </div>
            </div>

            <p className="relative text-sm sm:text-base text-[#1E293B] dark:text-[#E2E8F0] leading-relaxed max-w-xl mx-auto">
              شارك في {initiative?.category ?? 'المبادرة'}{' '}
              <strong className="text-[#0B3A5E] dark:text-[#7DD3FC]">
                «{record.initiativeTitle}»
              </strong>
              {initiative?.committeeName ? ` · تنظيم ${initiative.committeeName}` : ''}
              {stats.totalSessionsCount > 1
                ? ` · الالتزام: ${stats.attendedSessionsCount}/${stats.totalSessionsCount} جلسات (${stats.ratePercent}%)`
                : ''}
            </p>

            <div className="relative flex flex-wrap items-center justify-between gap-4 pt-5 border-t border-[#E2E8F0] dark:border-[#203959]">
              <div className="text-right space-y-1 text-xs text-[#475569] dark:text-[#CBD5E1]">
                <div>
                  تاريخ الإصدار:{' '}
                  <span className="font-mono-tabular font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                    {issuedDate}
                  </span>
                </div>
                <div>
                  {hasVerifiedCode ? 'رمز التحقق:' : 'مرجع البطاقة:'}{' '}
                  <span
                    dir="ltr"
                    className="font-mono-tabular font-bold text-[#0369A1] dark:text-[#38BDF8]"
                  >
                    {codeDisplay}
                  </span>
                </div>
              </div>
              <QrCodeSvg value={qrPayload} size={68} />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handlePrint}
                className="min-h-[42px] inline-flex items-center gap-2 px-4 rounded-xl itsu-btn-sovereign-gradient text-white text-xs font-bold"
              >
                <Printer className="w-4 h-4" aria-hidden="true" />
                <span>طباعة / حفظ PDF</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadHtml}
                className="min-h-[42px] inline-flex items-center gap-2 px-4 rounded-xl itsu-btn-surface-tint border text-xs font-bold"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>تحميل الشهادة</span>
              </button>
            </div>

            {verifyUrl && (
              <a
                href={verifyUrl}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3 rounded-lg text-xs font-semibold text-[#0369A1] dark:text-[#38BDF8] hover:underline"
              >
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                <span>التحقق من الرمز</span>
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
