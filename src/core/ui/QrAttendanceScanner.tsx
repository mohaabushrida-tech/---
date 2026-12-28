/**
 * الأساس المشترك · عناصر الواجهة المشتركة
 * أبرز الصادرات: QrScanOutcome، QrAttendanceScanner
 */
import { Camera, CheckCircle2, QrCode, Upload, X } from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  createNativeQrDetector,
  decodeQrFromImageFile,
  decodeQrFromVideoFrame,
  openEnvironmentCameraStream,
} from '../../utils/activities/qrDecoder';

export interface QrScanOutcome {
  ok: boolean;
  duplicate?: boolean;
  message: string;
}

interface QrAttendanceScannerProps {
  title?: string;
  subtitle?: string;
  placeholder?: string;
  submitLabel?: string;
  cameraHint?: string;
  continuousMode?: boolean;
  onScanCode: (rawPayload: string) => Promise<QrScanOutcome>;
}

const FRAME_SCAN_INTERVAL_MS = 160;
const PER_CODE_COOLDOWN_MS = 3200;
const MAX_CANVAS_WIDTH = 640;

export function QrAttendanceScanner({
  title = 'تسجيل الحضور بمسح رمز QR',
  subtitle = 'وجّه كاميرا الهاتف أو الحاسوب نحو رمز QR بالبطاقة، أو ارفع صورة للرمز أو أدخله يدوياً.',
  placeholder = 'أدخل كود البطاقة أو محتوى QR (ITSU-2026-... أو رقم القيد)',
  submitLabel = 'تحضير بالرمز',
  cameraHint = 'الكاميرا تعمل بشكل متواصل — مرّر البطاقات تباعاً ولن تُغلق الكاميرا إلا عند الضغط على إيقاف.',
  continuousMode = true,
  onScanCode,
}: QrAttendanceScannerProps) {
  const [cameraOpen, setCameraOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [manualInput, setManualInput] = useState('');
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [lastOutcome, setLastOutcome] = useState<QrScanOutcome | null>(null);
  const [sessionScanCount, setSessionScanCount] = useState(0);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const recentCodesRef = useRef<Map<string, number>>(new Map());
  const processingRef = useRef(false);
  const lastFrameScanAtRef = useRef(0);
  const onScanCodeRef = useRef(onScanCode);

  useEffect(() => {
    onScanCodeRef.current = onScanCode;
  }, [onScanCode]);

  const stopCamera = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  };

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const processScannedValue = async (rawValue: string, fromCamera = false) => {
    const cleaned = rawValue.trim();
    if (!cleaned || processingRef.current) return;

    const now = Date.now();
    if (fromCamera) {
      const normalizedKey = cleaned.toUpperCase();
      const lastAt = recentCodesRef.current.get(normalizedKey) ?? 0;
      if (now - lastAt < PER_CODE_COOLDOWN_MS) {
        return;
      }
      recentCodesRef.current.set(normalizedKey, now);
      if (recentCodesRef.current.size > 60) {
        for (const [k, ts] of recentCodesRef.current.entries()) {
          if (now - ts > PER_CODE_COOLDOWN_MS * 4) {
            recentCodesRef.current.delete(k);
          }
        }
      }
    }

    processingRef.current = true;
    setBusy(true);
    setInfoMsg(null);
    try {
      const outcome = await onScanCodeRef.current(cleaned);
      setLastOutcome(outcome);
      if (outcome.ok && !outcome.duplicate) {
        setSessionScanCount((c) => c + 1);
      }
      if (outcome.ok) {
        setManualInput(continuousMode && fromCamera ? '' : fromCamera ? cleaned : '');
      }
    } finally {
      processingRef.current = false;
      setBusy(false);
    }
  };

  const startCamera = async () => {
    setInfoMsg(null);
    setLastOutcome(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setInfoMsg('المتصفح الحالي لا يدعم فتح الكاميرا؛ يمكنك رفع صورة لرمز QR أو إدخال الرمز يدوياً.');
      return;
    }

    try {
      const stream = await openEnvironmentCameraStream();
      streamRef.current = stream;
      setCameraOpen(true);

      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      });

      const detector = createNativeQrDetector();

      const scanFrame = async () => {
        if (!videoRef.current || !streamRef.current) return;
        const video = videoRef.current;
        const now = performance.now();

        if (
          video.readyState >= 2 &&
          !processingRef.current &&
          now - lastFrameScanAtRef.current >= FRAME_SCAN_INTERVAL_MS
        ) {
          lastFrameScanAtRef.current = now;
          try {
            if (!canvasRef.current) {
              canvasRef.current = document.createElement('canvas');
            }
            const raw = await decodeQrFromVideoFrame(video, canvasRef.current, detector);
            if (raw) {
              await processScannedValue(raw, true);
            }
          } catch {
            // Continue continuous scanning on subsequent frames
          }
        }

        if (streamRef.current) {
          rafRef.current = requestAnimationFrame(() => {
            void scanFrame();
          });
        }
      };

      rafRef.current = requestAnimationFrame(() => {
        void scanFrame();
      });
    } catch {
      setInfoMsg('تعذر تشغيل الكاميرا (تحقق من منح الإذن في المتصفح).');
      stopCamera();
    }
  };

  const handleImageFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setInfoMsg(null);
    setLastOutcome(null);

    try {
      if (!canvasRef.current) {
        canvasRef.current = document.createElement('canvas');
      }
      const raw = await decodeQrFromImageFile(file, canvasRef.current);
      if (!raw) {
        setInfoMsg('لم يُعثر على رمز QR واضح في هذه الصورة.');
        return;
      }
      await processScannedValue(raw, false);
    } catch {
      setInfoMsg('تعذر قراءة الصورة المرفوعة كرمز QR.');
    }
  };

  const handleManualSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!manualInput.trim()) return;
    await processScannedValue(manualInput, false);
  };

  return (
    <div className="rounded-xl border border-[#CBD5E1] dark:border-[#244062] bg-[#F8FAFC] dark:bg-[#102238] p-4 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-start gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-white dark:bg-[#0C263B] border border-[#BAE6FD] dark:border-[#1E496D] text-[#0284C7] dark:text-[#38BDF8] flex items-center justify-center shrink-0">
            <QrCode className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <div className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">{title}</div>
            <p className="text-[11px] text-[#475569] dark:text-[#94A3B8] leading-relaxed">{subtitle}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {!cameraOpen ? (
            <button
              type="button"
              onClick={() => void startCamera()}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0284C7] text-white text-xs font-semibold hover:bg-[#0369A1] transition-colors whitespace-nowrap shrink-0"
            >
              <Camera className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{continuousMode ? 'تشغيل الكاميرا المتواصل' : 'مسح بالكاميرا'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={stopCamera}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#B91C1C] text-white text-xs font-semibold hover:bg-[#991B1B] transition-colors whitespace-nowrap shrink-0"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              <span>إيقاف الكاميرا</span>
            </button>
          )}

          <label className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0E1C2F] text-[#0F172A] dark:text-[#E2E8F0] text-xs font-semibold hover:border-[#0284C7] dark:hover:border-[#38BDF8] cursor-pointer whitespace-nowrap shrink-0">
            <Upload className="w-3.5 h-3.5 text-[#047857] dark:text-[#34D399]" aria-hidden="true" />
            <span>من صورة QR</span>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => void handleImageFile(e)}
              className="sr-only"
            />
          </label>
        </div>
      </div>

      {cameraOpen && (
        <div className="rounded-xl overflow-hidden border border-[#0284C7] bg-[#0F172A] p-2.5 space-y-2">
          <div className="flex items-center justify-between text-[11px] text-[#E2E8F0] px-1">
            <span className="font-semibold text-[#38BDF8]">
              الكاميرا قيد التشغيل المتواصل
            </span>
            <span className="font-mono-tabular text-[#CBD5E1]">
              مقروء بهذه الجلسة: {sessionScanCount}
            </span>
          </div>
          <video
            ref={videoRef}
            playsInline
            muted
            className="w-full max-h-56 rounded-lg object-cover bg-black"
          />
          <div className="text-[11px] text-[#CBD5E1] text-center">{cameraHint}</div>
        </div>
      )}

      <form onSubmit={handleManualSubmit} className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          dir="ltr"
          value={manualInput}
          onChange={(e) => setManualInput(e.target.value)}
          placeholder={placeholder}
          aria-label={title}
          className="flex-1 min-h-[40px] rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] px-3 py-2 text-xs font-mono-tabular text-left focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
        />
        <button
          type="submit"
          disabled={busy || !manualInput.trim()}
          className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg itsu-btn-sovereign-gradient text-white text-xs font-semibold disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{busy ? 'جارٍ التحقق...' : submitLabel}</span>
        </button>
      </form>

      {infoMsg && (
        <div className="p-2.5 rounded-lg bg-[#F0F9FF] dark:bg-[#0C263B] border border-[#BAE6FD] dark:border-[#1E496D] text-xs text-[#0369A1] dark:text-[#7DD3FC]">
          {infoMsg}
        </div>
      )}

      {lastOutcome && (
        <div
          role="status"
          className={`p-2.5 rounded-lg border text-xs font-semibold ${
            !lastOutcome.ok
              ? 'bg-[#FEF2F2] dark:bg-[#3A161D] border-[#FECACA] dark:border-[#7F1D1D] text-[#B91C1C] dark:text-[#FCA5A5]'
              : lastOutcome.duplicate
                ? 'bg-[#FFFBEB] dark:bg-[#2E210A] border-[#FDE68A] dark:border-[#78350F] text-[#92400E] dark:text-[#FDE68A]'
                : 'bg-[#ECFDF5] dark:bg-[#0B2922] border-[#A7F3D0] dark:border-[#155E4B] text-[#047857] dark:text-[#6EE7B7]'
          }`}
        >
          {lastOutcome.message}
        </div>
      )}
    </div>
  );
}
