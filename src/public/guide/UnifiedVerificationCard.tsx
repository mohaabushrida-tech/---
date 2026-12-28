/**
 * بوابة الطلبة العامة · دليل الاتحاد والتحقق
 * أبرز الصادرات: UnifiedVerificationCard
 */
import {
  AlertTriangle,
  Award,
  Check,
  CheckCircle2,
  Copy,
  IdCard,
  Printer,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { buildCardVerificationQrUrl } from '../../utils/media/cardVerification';
import type { UnifiedVerificationVerdict } from '../../utils/portal/guideSearch';
import { triggerIsolatedPrint } from '../../utils/media/printSystem';

interface UnifiedVerificationCardProps {
  verdict: UnifiedVerificationVerdict;
  checkedAtLabel: string;
}

export function UnifiedVerificationCard({
  verdict,
  checkedAtLabel,
}: UnifiedVerificationCardProps) {
  const printRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);

  const isActive = verdict.state === 'active';
  const isSuspended = verdict.state === 'suspended';
  const isRevoked = verdict.state === 'revoked';

  const containerClass = isActive
    ? 'border-[#A7F3D0] dark:border-[#155E4B] bg-[#ECFDF5] dark:bg-[#0B2922]'
    : isSuspended
      ? 'border-[#FCD34D] dark:border-[#6B4811] bg-[#FFFBEB] dark:bg-[#2E210A]/60'
      : 'border-[#FECACA] dark:border-[#7F1D1D] bg-[#FEF2F2] dark:bg-[#3A161D]';

  const headlineClass = isActive
    ? 'text-[#065F46] dark:text-[#6EE7B7]'
    : isSuspended
      ? 'text-[#92400E] dark:text-[#FCD34D]'
      : 'text-[#991B1B] dark:text-[#FCA5A5]';

  const StatusIcon = isActive
    ? verdict.docKind === 'certificate'
      ? Award
      : CheckCircle2
    : isSuspended
      ? AlertTriangle
      : isRevoked
        ? ShieldAlert
        : XCircle;

  const DocIcon = verdict.docKind === 'certificate' ? Award : IdCard;

  const handleCopyLink = async () => {
    const shareUrl = buildCardVerificationQrUrl(verdict.code);
    if (!shareUrl || !navigator.clipboard?.writeText) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked silently
    }
  };

  return (
    <div
      ref={printRef}
      role="status"
      aria-live="polite"
      dir="rtl"
      className={`rounded-xl border p-4 sm:p-5 space-y-4 ${containerClass}`}
    >
      {/* Official Print-Only Title */}
      <div className="hidden print:block text-center border-b border-[#CBD5E1] pb-3 mb-2">
        <div className="text-sm font-extrabold text-[#0F172A]">
          اتحاد طلبة كلية تقنية المعلومات — جامعة سبها
        </div>
        <div className="text-xs text-[#475569]">إفادة تحقق رسمية إلكترونية</div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <StatusIcon className={`w-5 h-5 shrink-0 mt-0.5 ${headlineClass}`} aria-hidden="true" />
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1]">
              <span className="inline-flex items-center gap-1">
                <DocIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{verdict.docKindLabel}</span>
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular" dir="ltr">
                {verdict.code}
              </span>
            </div>
            <div className={`font-display text-base font-extrabold ${headlineClass}`}>
              {verdict.statusHeadline}
            </div>
            <p className="text-xs text-[#334155] dark:text-[#E2E8F0] leading-relaxed">
              {verdict.statusDetail}
            </p>
          </div>
        </div>
      </div>

      {verdict.fields.length > 0 && (
        <dl className="pt-3 border-t border-current/15 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
          {verdict.fields.map((field) => (
            <div key={field.label} className="space-y-0.5">
              <dt className="text-[11px] text-[#475569] dark:text-[#CBD5E1]">{field.label}</dt>
              <dd
                className={`font-bold text-[#0F172A] dark:text-[#F1F5F9] ${
                  field.mono ? 'font-mono-tabular' : ''
                }`}
              >
                {field.value}
              </dd>
            </div>
          ))}
        </dl>
      )}

      <div className="pt-3 border-t border-current/15 flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <span className="font-mono-tabular text-[#475569] dark:text-[#CBD5E1]">
          وقت الفحص: {checkedAtLabel}
        </span>

        {verdict.state !== 'not_found' && (
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <button
              type="button"
              onClick={() => void handleCopyLink()}
              className="min-h-[36px] inline-flex items-center gap-1.5 px-3 rounded-lg bg-white/85 dark:bg-[#0E1C2F] border border-[#CBD5E1] dark:border-[#334155] text-[#0F172A] dark:text-[#F1F5F9] font-bold hover:bg-white"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-[#047857] dark:text-[#34D399]" aria-hidden="true" />
              ) : (
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{copied ? 'تم نسخ الرابط' : 'نسخ رابط التحقق'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (!triggerIsolatedPrint(printRef.current, 'a4-portrait')) {
                  window.print();
                }
              }}
              className="min-h-[36px] inline-flex items-center gap-1.5 px-3 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] text-white font-bold hover:bg-[#1E293B]"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>طباعة إفادة تحقق</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
