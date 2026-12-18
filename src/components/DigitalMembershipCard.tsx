import {
  Check,
  CheckCircle2,
  Clock3,
  Copy,
  Maximize2,
  Minimize2,
  QrCode,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useState } from 'react';
import { hasRealIssuedCardNumber, type DigitalCardStatusVariant } from '../utils/digitalCard';
import { ItsuMark, QrCodeSvg } from './ItsuBrand';

export interface DigitalMembershipCardProps {
  fullName: string;
  roleTitle: string;
  departmentLine: string;
  studentId: string;
  cardNumber: string;
  termLabel?: string;
  unionName?: string;
  unionCode?: string;
  universityName?: string;
  institutionName?: string;
  officialEmail?: string;
  statusVariant?: DigitalCardStatusVariant;
  statusShortLabel?: string;
  statusHeadline?: string;
  deliverySummary?: string;
  photoDataUrl?: string;
  qrValue?: string;
  patternSeed?: string;
  onVerifyPass?: (cardNumber: string) => void;
}

function DigitalHexLattice({ seed }: { seed: string }) {
  const patternId = `itsu-digital-hex-${seed.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full opacity-[0.06]"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <pattern id={patternId} width="44" height="76" patternUnits="userSpaceOnUse">
          <path
            d="M22 0L44 12.66V38L22 50.66L0 38V12.66L22 0ZM0 38L22 50.66V76L0 63.33V38ZM44 38L22 50.66V76L44 63.33V38Z"
            fill="none"
            stroke="#BAE6FD"
            strokeWidth="1"
          />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${patternId})`} />
    </svg>
  );
}

function StatusIcon({ variant, className }: { variant: DigitalCardStatusVariant; className?: string }) {
  if (variant === 'active') return <CheckCircle2 className={className} aria-hidden="true" />;
  if (variant === 'pending') return <Clock3 className={className} aria-hidden="true" />;
  if (variant === 'rejected' || variant === 'suspended') {
    return <ShieldAlert className={className} aria-hidden="true" />;
  }
  return <UserCheck className={className} aria-hidden="true" />;
}

const STATUS_TEXT_COLORS: Record<DigitalCardStatusVariant, string> = {
  active: 'text-[#6EE7B7]',
  pending: 'text-[#FDE68A]',
  rejected: 'text-[#FCA5A5]',
  suspended: 'text-[#FDBA74]',
  draft: 'text-[#7DD3FC]',
};

const TOP_STRIPE_GRADIENTS: Record<DigitalCardStatusVariant, string> = {
  active: 'linear-gradient(90deg, #0284C7 0%, #0EA5E9 45%, #10B981 100%)',
  pending: 'linear-gradient(90deg, #0284C7 0%, #F59E0B 100%)',
  rejected: 'linear-gradient(90deg, #B91C1C 0%, #F87171 100%)',
  suspended: 'linear-gradient(90deg, #C2410C 0%, #FB923C 100%)',
  draft: 'linear-gradient(90deg, #0369A1 0%, #38BDF8 100%)',
};

export function DigitalMembershipCard({
  fullName,
  roleTitle,
  departmentLine,
  studentId,
  cardNumber,
  termLabel = '2026 / 2027',
  unionName = 'اتحاد طلبة كلية تقنية المعلومات',
  unionCode = 'ITSU',
  universityName = 'جامعة سبها',
  institutionName = 'كلية تقنية المعلومات',
  officialEmail = 'itsu@fit.sebhau.edu.ly',
  statusVariant = 'active',
  statusShortLabel = 'معتمدة وسارية',
  statusHeadline = 'بطاقة عضوية إلكترونية معتمدة',
  deliverySummary = 'مفعّلة رقمياً عبر البوابة الرسمية',
  photoDataUrl,
  qrValue,
  patternSeed = 'digital-pass',
  onVerifyPass,
}: DigitalMembershipCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [copiedSerial, setCopiedSerial] = useState(false);
  const [qrZoomed, setQrZoomed] = useState(false);

  const realSerialIssued = hasRealIssuedCardNumber(cardNumber);
  const hasActiveQr = Boolean(qrValue && qrValue.trim() && statusVariant === 'active');

  const handleCopySerial = async () => {
    if (!realSerialIssued || typeof navigator === 'undefined' || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(cardNumber);
      setCopiedSerial(true);
      window.setTimeout(() => setCopiedSerial(false), 1800);
    } catch {
      // Ignore clipboard write failure in restricted contexts
    }
  };

  return (
    <article
      dir="rtl"
      data-testid="digital-membership-card"
      data-status-variant={statusVariant}
      className="itsu-keep-light relative overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-br from-[#0B162B] via-[#0F2744] to-[#0A1F38] text-white shadow-xl w-full max-w-[376px] mx-auto flex flex-col"
      aria-label={`البطاقة الإلكترونية للعضو ${fullName}`}
    >
      {/* Top Semantic Accent Ribbon */}
      <div
        className="h-1.5 w-full shrink-0"
        style={{ background: TOP_STRIPE_GRADIENTS[statusVariant] }}
        aria-hidden="true"
      />

      {/* Geometric Security Hex Mesh & Subtle Specular Glow */}
      <DigitalHexLattice seed={patternSeed} />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 w-56 h-56 rounded-full bg-[#0EA5E9]/12 blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-20 w-52 h-52 rounded-full bg-[#10B981]/10 blur-2xl"
      />

      <div className="relative p-5 sm:p-6 flex flex-col gap-5">
        {/* Zone 1: Clean Meta Status Bar + Full-Width Institutional Lockup (Zero Truncation) */}
        <header className="space-y-3 pb-4 border-b border-white/12">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span
              className={`inline-flex items-center gap-1.5 font-bold whitespace-nowrap ${STATUS_TEXT_COLORS[statusVariant]}`}
            >
              <StatusIcon variant={statusVariant} className="w-3.5 h-3.5 shrink-0" />
              <span>{statusShortLabel}</span>
            </span>
            <span className="font-mono-tabular text-[10.5px] text-[#94A3B8] whitespace-nowrap" dir="ltr">
              {unionCode} · {termLabel}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/[0.08] border border-white/15 flex items-center justify-center shrink-0">
              <ItsuMark appearance="mono-light" size={24} useExplicitHex />
            </div>
            <div className="min-w-0 flex-1">
              <div className="font-display text-[13.5px] font-bold text-white leading-snug">
                {unionName}
              </div>
              <div className="text-[11px] text-[#BAE6FD]/90 leading-snug">
                {institutionName} · {universityName}
              </div>
            </div>
          </div>
        </header>

        {/* Zone 2: Member Identity Hero (Portrait + Crisp Typography, Zero Floating Pills) */}
        <div className="flex items-center gap-4">
          <div className="shrink-0">
            {photoDataUrl && !imgFailed ? (
              <img
                src={photoDataUrl}
                alt={`الصورة الشخصية للعضو ${fullName}`}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-[76px] h-[94px] rounded-xl object-cover border border-white/25 bg-[#102238] shadow-md"
              />
            ) : (
              <div className="w-[76px] h-[94px] rounded-xl border border-dashed border-[#38BDF8]/45 bg-white/[0.05] flex flex-col items-center justify-center gap-1.5 p-2 text-center">
                <ItsuMark appearance="mono-light" size={24} useExplicitHex />
                <span className="text-[9.5px] font-semibold text-[#BAE6FD] leading-tight">
                  الصورة الشخصية
                </span>
              </div>
            )}
          </div>

          <div className="flex-1 min-w-0 space-y-1.5 text-right">
            <div className="text-[11px] font-bold text-[#38BDF8] leading-tight truncate">
              {roleTitle}
            </div>
            <h3 className="font-display text-lg font-extrabold text-white leading-snug text-balance">
              {fullName}
            </h3>
            <p className="text-xs text-[#CBD5E1] leading-relaxed">{departmentLine}</p>
          </div>
        </div>

        {/* Zone 3: Hairline-Separated Specification Ledger (Zero Card-Inside-Card Clutter) */}
        <dl className="border-y border-white/12 divide-y divide-white/10 text-xs">
          <div className="py-2.5 grid grid-cols-2 gap-3 items-center">
            <div>
              <dt className="text-[10.5px] text-[#94A3B8]">رقم العضوية</dt>
              <dd className="mt-0.5 flex items-center gap-1.5">
                <span
                  className={`font-mono-tabular text-[13px] font-bold ${
                    realSerialIssued ? 'text-[#6EE7B7]' : 'text-[#CBD5E1]'
                  }`}
                  dir="ltr"
                >
                  {cardNumber || 'PENDING'}
                </span>
                {realSerialIssued && (
                  <button
                    type="button"
                    onClick={() => void handleCopySerial()}
                    aria-label="نسخ رقم العضوية"
                    title="نسخ رقم العضوية"
                    className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-white/[0.08] hover:bg-white/[0.16] text-[#BAE6FD] transition-colors"
                  >
                    {copiedSerial ? (
                      <Check className="w-3 h-3 text-[#6EE7B7]" aria-hidden="true" />
                    ) : (
                      <Copy className="w-3 h-3" aria-hidden="true" />
                    )}
                  </button>
                )}
              </dd>
            </div>

            <div className="border-r border-white/10 pr-3">
              <dt className="text-[10.5px] text-[#94A3B8]">رقم القيد الجامعي</dt>
              <dd className="mt-0.5 font-mono-tabular text-[13px] font-bold text-white" dir="ltr">
                {studentId || '—'}
              </dd>
            </div>
          </div>

          <div className="py-2.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <dt className="text-[10.5px] text-[#94A3B8]">حالة البطاقة والتسليم</dt>
              <dd className="mt-0.5 text-[11.5px] font-semibold text-[#E2E8F0] truncate">
                {deliverySummary}
              </dd>
            </div>
            {copiedSerial && (
              <span className="text-[10.5px] font-bold text-[#6EE7B7] shrink-0">
                تم نسخ الرقم
              </span>
            )}
          </div>
        </dl>

        {/* Zone 4: Interactive QR Verification Dock */}
        <div className="space-y-3">
          {qrZoomed && hasActiveQr ? (
            <div className="rounded-xl bg-white text-[#0F172A] p-4 flex flex-col items-center gap-2.5 shadow-lg">
              <div className="w-full flex items-center justify-between text-xs border-b border-[#E2E8F0] pb-2">
                <span className="font-bold text-[#0369A1]">وضع المسح الواضح للQR</span>
                <button
                  type="button"
                  onClick={() => setQrZoomed(false)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#0F172A] text-[11px] font-semibold"
                >
                  <Minimize2 className="w-3 h-3" aria-hidden="true" />
                  <span>تصغير</span>
                </button>
              </div>
              <QrCodeSvg value={qrValue!} size={168} className="!p-1 !border-0" />
              <div className="font-mono-tabular text-xs font-extrabold text-[#0F172A]" dir="ltr">
                {cardNumber}
              </div>
              <p className="text-[11px] text-[#475569] text-center">
                وجّه كاميرا لجنة التنظيم نحو هذا الرمز لإثبات الحضور أو التحقق الفوري
              </p>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-3.5 rounded-xl bg-white/[0.06] border border-white/12 p-3">
              <div className="min-w-0 flex-1 space-y-1.5 text-right">
                <div className="inline-flex items-center gap-1.5 text-[11.5px] font-bold text-[#38BDF8]">
                  <QrCode className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>التحقق الرقمي الفوري</span>
                </div>
                <p className="text-[11px] text-[#CBD5E1] leading-snug">{statusHeadline}</p>
                {hasActiveQr && (
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => setQrZoomed(true)}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[#BAE6FD] hover:text-white underline underline-offset-4"
                    >
                      <Maximize2 className="w-3 h-3" aria-hidden="true" />
                      <span>تكبير QR</span>
                    </button>
                    {onVerifyPass && realSerialIssued && (
                      <>
                        <span className="text-white/25" aria-hidden="true">
                          ·
                        </span>
                        <button
                          type="button"
                          onClick={() => onVerifyPass(cardNumber)}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-[#6EE7B7] hover:text-white underline underline-offset-4"
                        >
                          <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                          <span>فحص السجل</span>
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>

              <div className="shrink-0 bg-white p-1.5 rounded-xl shadow-sm">
                {hasActiveQr ? (
                  <QrCodeSvg value={qrValue!} size={68} className="!p-0 !border-0" />
                ) : (
                  <div className="w-[68px] h-[68px] rounded-lg bg-[#F8FAFC] border border-dashed border-[#94A3B8]/50 flex flex-col items-center justify-center text-center p-1 gap-0.5">
                    <QrCode className="w-4 h-4 text-[#0284C7]" aria-hidden="true" />
                    <span className="text-[8.5px] font-bold text-[#0369A1] leading-tight">
                      {statusVariant === 'active' ? 'QR معتمد' : 'عند الاعتماد'}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Zone 5: Quiet Institutional Footer */}
        <footer className="pt-2 border-t border-white/10 flex items-center justify-between gap-2 text-[10.5px] text-[#94A3B8]">
          <span className="font-mono-tabular truncate" dir="ltr">
            {officialEmail}
          </span>
          <span className="font-mono-tabular font-semibold text-[#BAE6FD] shrink-0 whitespace-nowrap">
            {unionCode} Digital Pass
          </span>
        </footer>
      </div>
    </article>
  );
}

export interface DigitalMembershipCardBackProps {
  unionName?: string;
  unionCode?: string;
  universityName?: string;
  institutionName?: string;
  officialEmail?: string;
  cardNumber?: string;
  termLabel?: string;
  patternSeed?: string;
  onVerifyPass?: (cardNumber: string) => void;
}

export function DigitalMembershipCardBack({
  unionName = 'اتحاد طلبة كلية تقنية المعلومات',
  unionCode = 'ITSU',
  universityName = 'جامعة سبها',
  institutionName = 'كلية تقنية المعلومات',
  officialEmail = 'itsu@fit.sebhau.edu.ly',
  cardNumber,
  termLabel = '2026 / 2027',
  patternSeed = 'digital-back',
  onVerifyPass,
}: DigitalMembershipCardBackProps) {
  const realSerialIssued = hasRealIssuedCardNumber(cardNumber);

  return (
    <article
      dir="rtl"
      data-testid="digital-membership-card-back"
      className="itsu-keep-light relative overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-br from-[#0A182E] via-[#0E2542] to-[#0B1B30] text-white shadow-xl w-full max-w-[376px] mx-auto flex flex-col"
      aria-label="الوجه الخلفي للبطاقة الإلكترونية وضوابط الاستخدام"
    >
      <div
        className="h-1.5 w-full shrink-0"
        style={{ background: 'linear-gradient(90deg, #047857 0%, #0284C7 60%, #0F172A 100%)' }}
        aria-hidden="true"
      />
      <DigitalHexLattice seed={`${patternSeed}-b`} />

      <div className="relative p-5 sm:p-6 flex flex-col gap-5">
        <header className="flex items-center justify-between gap-3 pb-4 border-b border-white/12">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/[0.08] border border-white/15 flex items-center justify-center shrink-0">
              <ItsuMark appearance="mono-light" size={24} useExplicitHex />
            </div>
            <div className="min-w-0">
              <div className="font-display text-[13.5px] font-bold text-white leading-snug">
                ضوابط البطاقة الإلكترونية
              </div>
              <div className="text-[11px] text-[#BAE6FD]/90 leading-snug">
                {unionName} · {institutionName}
              </div>
            </div>
          </div>
          <span className="font-mono-tabular text-[11px] font-bold text-[#6EE7B7] shrink-0">
            {unionCode}
          </span>
        </header>

        <div className="space-y-3 text-xs leading-relaxed text-[#E2E8F0]">
          <div className="space-y-1">
            <h4 className="font-display text-xs font-bold text-[#6EE7B7]">
              صلاحيات وإرشادات الاستخدام
            </h4>
            <ul className="space-y-2 text-[11.5px] text-[#CBD5E1]">
              <li className="flex items-start gap-2">
                <span className="text-[#38BDF8] font-bold" aria-hidden="true">
                  •
                </span>
                <span>
                  تُعتمد هذه البطاقة الإلكترونية لإثبات العضوية وتسجيل الحضور في فعاليات ومجالس{' '}
                  {unionName}.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-[#38BDF8] font-bold" aria-hidden="true">
                  •
                </span>
                <span>
                  النسخة البلاستيكية الرسمية تُطبع بمكتب الاتحاد وتُسلّم يداً بيد وفق السجل المعتمد.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-[#38BDF8] font-bold" aria-hidden="true">
                  •
                </span>
                <span>
                  عند تغيير البيانات الأكاديمية أو فقدان البطاقة الورقية يُقدّم الطلب من التبويبات المجاورة مباشرة.
                </span>
              </li>
            </ul>
          </div>

          <div className="pt-3 border-t border-white/12 flex items-center justify-between gap-2 text-[11px]">
            <div>
              <div className="text-[10px] text-[#94A3B8]">العام الجامعي</div>
              <div className="font-mono-tabular font-bold text-white" dir="ltr">
                {termLabel}
              </div>
            </div>
            <div className="text-left">
              <div className="text-[10px] text-[#94A3B8]">التحقق العلني الفوري</div>
              {onVerifyPass && realSerialIssued ? (
                <button
                  type="button"
                  onClick={() => onVerifyPass(cardNumber!)}
                  className="font-mono-tabular font-bold text-[#6EE7B7] hover:text-white underline underline-offset-4"
                  dir="ltr"
                >
                  {cardNumber} ↗
                </button>
              ) : (
                <div className="font-mono-tabular font-semibold text-[#BAE6FD]" dir="ltr">
                  {universityName}
                </div>
              )}
            </div>
          </div>
        </div>

        <footer className="pt-2 border-t border-white/10 flex items-center justify-between gap-2 text-[10.5px] text-[#94A3B8]">
          <span className="font-mono-tabular truncate" dir="ltr">
            {officialEmail}
          </span>
          <span className="text-[#BAE6FD] font-semibold shrink-0">وثيقة إلكترونية موثقة</span>
        </footer>
      </div>
    </article>
  );
}
