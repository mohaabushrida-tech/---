/**
 * مساحة فريق الاتحاد · القوالب الرسمية والطباعة
 * أبرز الصادرات: ITSU_CARD_HERO_GRADIENT، ITSU_CARD_FOOTER_GRADIENT، Cr80ResponsiveCardBox، UnifiedCr80CardFrontProps، UnifiedCr80CardFront
 */
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { computeCr80PreviewScale } from '../../utils/media/printSystem';
import { ItsuMark, QrCodeSvg } from '../../core/ui/ItsuBrand';

export const ITSU_CARD_HERO_GRADIENT =
  'linear-gradient(135deg, #0F172A 0%, #0C3051 36%, #0369A1 72%, #047857 100%)';

export const ITSU_CARD_FOOTER_GRADIENT =
  'linear-gradient(90deg, #047857 0%, #0369A1 48%, #0F172A 100%)';

function InlineHexPattern({
  stroke = '#FFFFFF',
  opacity = 0.14,
  idSuffix,
}: {
  stroke?: string;
  opacity?: number;
  idSuffix: string;
}) {
  const patternId = `itsu-card-hex-${idSuffix}`;
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <pattern
          id={patternId}
          width="42"
          height="73.5"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M21 0L42 12.25V36.75L21 49L0 36.75V12.25L21 0ZM0 36.75L21 49V73.5L0 61.25V36.75ZM42 36.75L21 49V73.5L42 61.25V36.75Z"
            fill="none"
            stroke={stroke}
            strokeOpacity={opacity}
            strokeWidth="1"
          />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${patternId})`} />
    </svg>
  );
}

/**
 * Wraps the exact 324×204px (85.6×54mm CR80) card surface so screen previews
 * scale down cleanly on ultra-narrow mobile containers without clipping or scrolling,
 * while keeping exact unscaled physical millimeter proportions inside A4 sheets or print.
 */
export function Cr80ResponsiveCardBox({
  locked = false,
  maxScale = 1.08,
  children,
}: {
  locked?: boolean;
  maxScale?: number;
  children: ReactNode;
}) {
  const outerRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(1);

  useLayoutEffect(() => {
    if (locked) {
      setScale(1);
      return;
    }
    const el = outerRef.current;
    if (!el) return;

    const update = () => {
      const w = el.clientWidth;
      if (w <= 0) return;
      setScale(computeCr80PreviewScale(w, maxScale));
    };

    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [locked, maxScale]);

  if (locked) {
    return <div className="itsu-cr80-locked-box inline-block">{children}</div>;
  }

  const scaledW = Math.round(324 * scale);
  const scaledH = Math.round(204 * scale);

  return (
    <div ref={outerRef} className="w-full flex justify-center">
      <div
        className="itsu-cr80-scale-stage relative shrink-0"
        dir="ltr"
        style={{ width: `${scaledW}px`, height: `${scaledH}px` }}
      >
        <div
          dir="rtl"
          className="itsu-cr80-scale-inner"
          style={{
            width: '324px',
            height: '204px',
            position: 'absolute',
            top: 0,
            left: 0,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}

export interface UnifiedCr80CardFrontProps {
  fullName: string;
  roleTitle: string;
  departmentLine: string;
  idLine: string;
  cardNumber: string;
  termLabel?: string;
  unionName?: string;
  unionCode?: string;
  universityName?: string;
  officialEmail?: string;
  statusLabel?: string;
  photoDataUrl?: string;
  qrValue?: string;
  qrEmptyLabel?: string;
  patternSeed?: string;
}

export function UnifiedCr80CardFront({
  fullName,
  roleTitle,
  departmentLine,
  idLine,
  cardNumber,
  termLabel = '2026 / 2027',
  unionName = 'اتحاد طلبة كلية تقنية المعلومات',
  unionCode = 'ITSU',
  universityName = 'جامعة سبها',
  officialEmail = 'itsu@fit.sebhau.edu.ly',
  statusLabel = 'بطاقة عضوية رسمية معتمدة',
  photoDataUrl,
  qrValue,
  qrEmptyLabel = 'QR عند الاعتماد',
  patternSeed = 'front',
}: UnifiedCr80CardFrontProps) {
  return (
    <div
      dir="rtl"
      className="itsu-cr80-card-surface itsu-keep-light relative overflow-hidden rounded-[10px] border border-[#CBD5E1] bg-white text-[#0F172A] w-[324px] h-[204px] flex flex-col justify-between shadow-xs"
      aria-label={`الوجه الأمامي للبطاقة الرسمية ${fullName}`}
    >
      {/* Subtle geometric background over white print field */}
      <InlineHexPattern stroke="#0284C7" opacity={0.075} idSuffix={`f-${patternSeed}`} />

      {/* Top Gradient Identity Header (48px) */}
      <div
        className="relative h-[48px] px-2.5 flex items-center justify-between gap-2 text-white shrink-0 overflow-hidden"
        style={{ background: ITSU_CARD_HERO_GRADIENT }}
      >
        <InlineHexPattern stroke="#FFFFFF" opacity={0.14} idSuffix={`fh-${patternSeed}`} />
        <div className="relative flex items-center gap-2 min-w-0">
          <ItsuMark appearance="mono-light" size={26} useExplicitHex />
          <div className="min-w-0 leading-tight">
            <div className="font-display text-[10.5px] font-extrabold text-white truncate">
              {unionName}
            </div>
            <div className="text-[8px] font-medium text-[#BAE6FD] truncate">
              {universityName} · <span className="font-mono-tabular font-bold">{unionCode}</span>
            </div>
          </div>
        </div>
        <div className="relative text-left shrink-0 leading-tight">
          <div className="text-[7.5px] font-bold text-[#6EE7B7] whitespace-nowrap">{termLabel}</div>
          <div className="font-mono-tabular text-[9px] font-extrabold text-white whitespace-nowrap" dir="ltr">
            {cardNumber}
          </div>
        </div>
      </div>

      {/* Main Middle Body: Photo (Right) + Variable Info (Center) + QR Verification (Left) */}
      <div className="relative flex-1 min-h-0 px-2.5 py-2 flex items-center justify-between gap-2">
        {/* Photo Box */}
        <div className="shrink-0">
          {photoDataUrl ? (
            <img
              src={photoDataUrl}
              alt={`صورة ${fullName}`}
              className="w-[48px] h-[62px] rounded-md object-cover border border-[#CBD5E1] bg-[#F8FAFC]"
            />
          ) : (
            <div className="w-[48px] h-[62px] rounded-md border border-[#BAE6FD] bg-[#F0F9FF] flex flex-col items-center justify-center gap-1 p-1 text-center">
              <ItsuMark appearance="color" size={20} useExplicitHex />
              <span className="text-[7px] font-bold text-[#0369A1] leading-tight">صورة العضو</span>
            </div>
          )}
        </div>

        {/* Variable Holder Info */}
        <div className="flex-1 min-w-0 space-y-0.5 text-right">
          <div className="font-display text-[12px] font-extrabold text-[#0F172A] leading-tight line-clamp-2">
            {fullName}
          </div>
          <div className="text-[9.5px] font-bold text-[#0369A1] truncate">{roleTitle}</div>
          <div className="text-[8.5px] text-[#475569] truncate">{departmentLine}</div>
          <div className="font-mono-tabular text-[8.5px] font-bold text-[#0F172A] truncate">
            {idLine}
          </div>
        </div>

        {/* QR Code on FRONT Face */}
        <div className="shrink-0 flex flex-col items-center gap-0.5">
          {qrValue && qrValue.trim() ? (
            <div className="p-0.5 rounded-md bg-white border border-[#BAE6FD] shadow-2xs">
              <QrCodeSvg
                value={qrValue}
                size={56}
                className="!p-0.5 !border-0 !rounded-sm"
              />
            </div>
          ) : (
            <div className="w-[60px] h-[60px] rounded-md border border-dashed border-[#0284C7]/60 bg-[#F8FAFC] flex items-center justify-center text-center p-1 text-[7.5px] font-bold text-[#0369A1] leading-tight">
              {qrEmptyLabel}
            </div>
          )}
          <span
            className="font-mono-tabular text-[7.5px] font-extrabold text-[#0369A1] leading-none"
            dir="ltr"
          >
            {cardNumber}
          </span>
        </div>
      </div>

      {/* Bottom Rich Gradient Strip (22px) */}
      <div
        className="relative h-[22px] px-2.5 flex items-center justify-between gap-2 text-white shrink-0"
        style={{ background: ITSU_CARD_FOOTER_GRADIENT }}
      >
        <span className="text-[8px] font-bold text-[#D1FAE5] truncate">{statusLabel}</span>
        <span className="font-mono-tabular text-[7.5px] text-[#E0F2FE] shrink-0" dir="ltr">
          {officialEmail}
        </span>
      </div>
    </div>
  );
}

export interface UnifiedCr80CardBackProps {
  unionName?: string;
  unionCode?: string;
  universityName?: string;
  officialEmail?: string;
  subtitle?: string;
  patternSeed?: string;
}

/**
 * 100% Uniform Institutional Back Face across every printed card.
 * Contains zero member-specific names, serials, or QR codes so stacked pre-printed backs
 * never suffer front-to-back pairing mismatches.
 */
export function UnifiedCr80CardBack({
  unionName = 'اتحاد طلبة كلية تقنية المعلومات',
  unionCode = 'ITSU',
  universityName = 'جامعة سبها',
  officialEmail = 'itsu@fit.sebhau.edu.ly',
  subtitle = 'الهوية المؤسسية المعتمدة · التحقق من الأمام',
  patternSeed = 'uniform-back',
}: UnifiedCr80CardBackProps) {
  return (
    <div
      dir="rtl"
      className="itsu-cr80-card-surface itsu-keep-light relative overflow-hidden rounded-[10px] border border-[#0F172A] text-white w-[324px] h-[204px] p-3 flex flex-col justify-between shadow-xs"
      style={{ background: ITSU_CARD_HERO_GRADIENT }}
      aria-label="الوجه الخلفي الموحد لبطاقة العضوية الرسمية"
    >
      <InlineHexPattern stroke="#FFFFFF" opacity={0.13} idSuffix={`b-${patternSeed}`} />

      {/* Large Subtle Corner Emblem Watermark */}
      <div className="pointer-events-none absolute -bottom-4 -left-4 opacity-10" aria-hidden="true">
        <ItsuMark appearance="mono-light" size={92} useExplicitHex />
      </div>

      {/* Header */}
      <div className="relative flex items-center justify-between gap-2 border-b border-white/20 pb-1.5">
        <div className="flex items-center gap-2 min-w-0">
          <ItsuMark appearance="mono-light" size={24} useExplicitHex />
          <div className="min-w-0 leading-tight">
            <div className="font-display text-[10.5px] font-extrabold text-white truncate">
              {unionName}
            </div>
            <div className="text-[8px] text-[#BAE6FD] truncate">
              {universityName} · {subtitle}
            </div>
          </div>
        </div>
        <span className="shrink-0 px-1.5 py-0.5 rounded bg-white/10 border border-white/20 font-mono-tabular text-[8px] font-bold text-[#6EE7B7]">
          {unionCode}
        </span>
      </div>

      {/* Uniform Institutional Regulations Box */}
      <div className="relative rounded-lg bg-white/10 border border-white/20 px-2.5 py-2 space-y-1">
        <div className="text-[9px] font-extrabold text-[#6EE7B7]">
          ضوابط وتعليمات البطاقة الرسمية الموحّدة
        </div>
        <ul className="text-[8px] text-white/95 space-y-0.5 leading-snug">
          <li>• هذه البطاقة وثيقة رسمية مملوكة لـ {unionName}.</li>
          <li>• تُبرز لإثبات الصفة الطلابية وحضور الفعاليات والمجالس الرسمية.</li>
          <li>• للتحقق الفوري من الصلاحية يُمسح رمز QR المطبوع على الوجه الأمامي.</li>
        </ul>
      </div>

      {/* Uniform Footer */}
      <div className="relative pt-1.5 border-t border-white/20 flex items-center justify-between gap-2 text-[7.5px]">
        <span className="text-[#BAE6FD] font-semibold truncate">
          يُرجى تسليمها لأمانة الاتحاد عند العثور عليها
        </span>
        <span className="font-mono-tabular font-semibold text-white shrink-0" dir="ltr">
          {officialEmail}
        </span>
      </div>
    </div>
  );
}
