import jsQR from 'jsqr';
import { Camera, CheckCircle2, QrCode, Upload, X } from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';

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

  const decodeWithJsQr = (
    source: HTMLVideoElement | ImageBitmap,
    width: number,
    height: number
  ): string | null => {
    if (width <= 0 || height <= 0) return null;
    if (!canvasRef.current) {
      canvasRef.current = document.createElement('canvas');
    }
    const canvas = canvasRef.current;
    const scale = width > MAX_CANVAS_WIDTH ? MAX_CANVAS_WIDTH / width : 1;
    const targetW = Math.max(1, Math.round(width * scale));
    const targetH = Math.max(1, Math.round(height * scale));
    if (canvas.width !== targetW) canvas.width = targetW;
    if (canvas.height !== targetH) canvas.height = targetH;

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(source, 0, 0, targetW, targetH);
    const imgData = ctx.getImageData(0, 0, targetW, targetH);
    const decoded = jsQR(imgData.data, targetW, targetH, {
      inversionAttempts: 'attemptBoth',
    });
    return decoded?.data?.trim() || null;
  };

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

    const BarcodeDetectorCtor = (
      window as unknown as {
        BarcodeDetector?: new (opts?: { formats?: string[] }) => {
          detect: (source: ImageBitmapSource) => Promise<{ rawValue?: string }[]>;
        };
      }
    ).BarcodeDetector;

    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
        });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({ video: true });
      }
      streamRef.current = stream;
      setCameraOpen(true);

      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      });

      const detector = BarcodeDetectorCtor
        ? new BarcodeDetectorCtor({ formats: ['qr_code'] })
        : null;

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
            let raw: string | null = null;
            if (detector) {
              const codes = await detector.detect(video);
              raw = codes[0]?.rawValue?.trim() || null;
            }
            if (!raw) {
              raw = decodeWithJsQr(video, video.videoWidth, video.videoHeight);
            }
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

    const BarcodeDetectorCtor = (
      window as unknown as {
        BarcodeDetector?: new (opts?: { formats?: string[] }) => {
          detect: (source: ImageBitmapSource) => Promise<{ rawValue?: string }[]>;
        };
      }
    ).BarcodeDetector;

    try {
      const bitmap = await createImageBitmap(file);
      let raw: string | null = null;
      if (BarcodeDetectorCtor) {
        try {
          const detector = new BarcodeDetectorCtor({ formats: ['qr_code'] });
          const detected = await detector.detect(bitmap);
          raw = detected[0]?.rawValue?.trim() || null;
        } catch {
          raw = null;
        }
      }
      if (!raw) {
        raw = decodeWithJsQr(bitmap, bitmap.width, bitmap.height);
      }
      bitmap.close?.();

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
    <div className="rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-4 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-start gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-white border border-[#BAE6FD] text-[#0284C7] flex items-center justify-center shrink-0">
            <QrCode className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <div className="text-xs font-bold text-[#0F172A]">{title}</div>
            <p className="text-[11px] text-[#475569] leading-relaxed">{subtitle}</p>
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

          <label className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A] text-xs font-semibold hover:border-[#0284C7] cursor-pointer whitespace-nowrap shrink-0">
            <Upload className="w-3.5 h-3.5 text-[#047857]" aria-hidden="true" />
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
          className="flex-1 min-h-[40px] rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-mono-tabular text-left focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
        />
        <button
          type="submit"
          disabled={busy || !manualInput.trim()}
          className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-[#1E293B] disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{busy ? 'جارٍ التحقق...' : submitLabel}</span>
        </button>
      </form>

      {infoMsg && (
        <div className="p-2.5 rounded-lg bg-[#F0F9FF] border border-[#BAE6FD] text-xs text-[#0369A1]">
          {infoMsg}
        </div>
      )}

      {lastOutcome && (
        <div
          role="status"
          className={`p-2.5 rounded-lg border text-xs font-semibold ${
            !lastOutcome.ok
              ? 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]'
              : lastOutcome.duplicate
                ? 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]'
                : 'bg-[#ECFDF5] border-[#A7F3D0] text-[#047857]'
          }`}
        >
          {lastOutcome.message}
        </div>
      )}
    </div>
  );
}
