/**
 * بوابة الطلبة العامة · العضوية والبطاقة الرقمية
 * أبرز الصادرات: Interactive3DPass
 */
import { RotateCw, ShieldCheck } from 'lucide-react';
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from 'motion/react';
import { useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { useMotionPreference } from '../../hooks/useMotionPreference';
import { ItsuMark, QrCodeSvg } from '../../core/ui/ItsuBrand';

interface Interactive3DPassProps {
  front: ReactNode;
  cardNumber?: string;
  studentId?: string;
  fullName?: string;
  termLabel?: string;
  unionName?: string;
  unionCode?: string;
  officialEmail?: string;
  qrValue?: string;
  isActive?: boolean;
  flipped?: boolean;
  onFlippedChange?: (flipped: boolean) => void;
}

/**
 * Hardware-accelerated 3D interactive tilt & full front/back flip card for the Digital Membership Pass.
 * Zero WebGL overhead — smooth 60fps CSS 3D transforms with automatic low-power device fallback.
 */
export function Interactive3DPass({
  front,
  cardNumber = '',
  studentId = '',
  fullName = '',
  termLabel = '2026 / 2027',
  unionName = 'اتحاد طلبة كلية تقنية المعلومات',
  unionCode = 'ITSU',
  officialEmail = 'itsu@fit.sebhau.edu.ly',
  qrValue,
  isActive = false,
  flipped: controlledFlipped,
  onFlippedChange,
}: Interactive3DPassProps) {
  const { isLiteMode } = useMotionPreference();
  const [internalFlipped, setInternalFlipped] = useState(false);
  const flipped = controlledFlipped ?? internalFlipped;
  const setFlipped = (next: boolean | ((prev: boolean) => boolean)) => {
    const resolved = typeof next === 'function' ? next(flipped) : next;
    if (onFlippedChange) {
      onFlippedChange(resolved);
    } else {
      setInternalFlipped(resolved);
    }
  };
  const stageRef = useRef<HTMLDivElement>(null);

  const mouseX = useMotionValue(0.5);
  const mouseY = useMotionValue(0.5);

  const tiltY = useSpring(useTransform(mouseX, [0, 1], [-8, 8]), {
    stiffness: 180,
    damping: 22,
  });
  const tiltX = useSpring(useTransform(mouseY, [0, 1], [7, -7]), {
    stiffness: 180,
    damping: 22,
  });
  const sheenX = useTransform(mouseX, [0, 1], ['0%', '100%']);
  const sheenY = useTransform(mouseY, [0, 1], ['0%', '100%']);
  const sheenBackground = useTransform(
    [sheenX, sheenY],
    ([x, y]) =>
      `radial-gradient(280px circle at ${x} ${y}, rgba(186,230,253,0.18), transparent 62%)`
  );

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (isLiteMode || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    mouseX.set((e.clientX - rect.left) / rect.width);
    mouseY.set((e.clientY - rect.top) / rect.height);
  };

  const handleMouseLeave = () => {
    mouseX.set(0.5);
    mouseY.set(0.5);
  };

  const hasQr = Boolean(isActive && qrValue && qrValue.trim());

  return (
    <div className="space-y-3 w-full max-w-[376px] mx-auto">
      <div
        ref={stageRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{ perspective: isLiteMode ? 'none' : '1200px' }}
        className="w-full"
      >
        <motion.div
          style={
            isLiteMode
              ? undefined
              : {
                  rotateX: flipped ? 0 : tiltX,
                  rotateY: flipped ? 0 : tiltY,
                  transformStyle: 'preserve-3d',
                }
          }
          className="w-full"
        >
          <motion.div
            animate={
              isLiteMode
                ? { opacity: 1 }
                : { rotateY: flipped ? 180 : 0 }
            }
            transition={{ duration: 0.62, ease: [0.22, 1, 0.36, 1] }}
            style={
              isLiteMode
                ? undefined
                : {
                    transformStyle: 'preserve-3d',
                  }
            }
            className="relative w-full"
          >
            {/* Front Face */}
            <div
              style={
                isLiteMode
                  ? { display: flipped ? 'none' : 'block' }
                  : { backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }
              }
              className="relative"
            >
              {front}
              {!isLiteMode && (
                <motion.div
                  aria-hidden="true"
                  style={{
                    background: sheenBackground,
                  }}
                  className="pointer-events-none absolute inset-0 rounded-2xl mix-blend-screen opacity-75"
                />
              )}
            </div>

          {/* Back Face — Institutional Verification Seal & Large Scannable QR */}
          <div
            dir="rtl"
            style={
              isLiteMode
                ? { display: flipped ? 'flex' : 'none' }
                : {
                    transform: 'rotateY(180deg)',
                    backfaceVisibility: 'hidden',
                    WebkitBackfaceVisibility: 'hidden',
                  }
            }
            className={`${
              isLiteMode ? 'relative min-h-[420px]' : 'absolute inset-0'
            } itsu-keep-light overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-br from-[#081224] via-[#0D213B] to-[#082424] text-white shadow-xl flex flex-col justify-between p-5 sm:p-6`}
          >
            {/* Magnetic / Verification Stripe */}
            <div className="space-y-4">
              <div className="-mx-5 sm:-mx-6 -mt-5 sm:-mt-6 h-10 bg-gradient-to-l from-[#0284C7]/35 via-[#0F172A] to-[#10B981]/30 border-b border-white/15 flex items-center justify-between px-5 text-[11px] font-mono-tabular text-[#BAE6FD]">
                <span dir="ltr">{unionCode} · VERIFY</span>
                <span>{termLabel}</span>
              </div>

              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                  <ItsuMark appearance="mono-light" size={20} useExplicitHex />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-white truncate">{unionName}</div>
                  <div className="text-[11px] text-[#7DD3FC]">ظهر البطاقة الرسمي والتحقق</div>
                </div>
              </div>
            </div>

            <div className="flex flex-col items-center justify-center gap-2.5 my-3">
              {hasQr ? (
                <div className="p-2.5 rounded-xl bg-white shadow-lg">
                  <QrCodeSvg value={qrValue!} size={132} className="!p-0 !border-0" />
                </div>
              ) : (
                <div className="w-[148px] h-[148px] rounded-xl border border-dashed border-white/30 bg-white/5 flex flex-col items-center justify-center text-center p-3 gap-2">
                  <ShieldCheck className="w-7 h-7 text-[#38BDF8]" aria-hidden="true" />
                  <span className="text-[11px] text-[#BAE6FD] leading-snug">
                    سيُفعّل رمز المسح الفوري فور اعتماد العضوية
                  </span>
                </div>
              )}
              <div className="text-center space-y-0.5">
                {fullName && <div className="text-xs font-bold text-white">{fullName}</div>}
                <div className="font-mono-tabular text-[11px] text-[#6EE7B7]" dir="ltr">
                  {cardNumber || 'PENDING'} {studentId ? `· ${studentId}` : ''}
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-white/12 space-y-1.5 text-[10.5px] text-[#CBD5E1] text-center leading-relaxed">
              <p>هذه البطاقة إلكترونية رسمية ومرتبطة بسجل الاتحاد؛ يمكنك مسح الرمز للتأكد من سريانها.</p>
              <div className="font-mono-tabular text-[#7DD3FC]" dir="ltr">
                {officialEmail}
              </div>
            </div>
          </div>
          </motion.div>
        </motion.div>
      </div>

      <div className="flex justify-center">
        <button
          type="button"
          onClick={() => setFlipped((prev) => !prev)}
          className="min-h-[40px] inline-flex items-center gap-2 px-4 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#244166] bg-white dark:bg-[#0E1C2F] text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#0284C7] dark:hover:border-[#38BDF8] transition-colors shadow-xs"
        >
          <RotateCw
            className={`w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8] transition-transform duration-300 ${
              flipped ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
          <span>{flipped ? 'عرض الوجه الأمامي للبطاقة' : 'اقلب البطاقة لعرض الـ QR الرسمي'}</span>
        </button>
      </div>
    </div>
  );
}
