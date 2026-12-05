import { Camera, CheckCircle2, QrCode, Upload, X } from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';

export interface QrScanOutcome {
  ok: boolean;
  message: string;
}

interface QrAttendanceScannerProps {
  title?: string;
  subtitle?: string;
  placeholder?: string;
  onScanCode: (rawPayload: string) => Promise<QrScanOutcome>;
}

export function QrAttendanceScanner({
  title = 'تسجيل الحضور بمسح رمز QR',
  subtitle = 'وجّه كاميرا الهاتف أو الحاسوب نحو رمز QR بالبطاقة، أو ارفع صورة للرمز أو أدخله يدوياً.',
  placeholder = 'أدخل كود البطاقة أو محتوى QR (ITSU-2026-... أو رقم القيد)',
  onScanCode,
}: QrAttendanceScannerProps) {
  const [cameraOpen, setCameraOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [manualInput, setManualInput] = useState('');
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [lastOutcome, setLastOutcome] = useState<QrScanOutcome | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastScannedRef = useRef<{ code: string; at: number }>({ code: '', at: 0 });
  const processingRef = useRef(false);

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
    if (
      fromCamera &&
      lastScannedRef.current.code === cleaned &&
      now - lastScannedRef.current.at < 2000
    ) {
      return;
    }
    lastScannedRef.current = { code: cleaned, at: now };
    processingRef.current = true;
    setBusy(true);
    setInfoMsg(null);
    try {
      const outcome = await onScanCode(cleaned);
      setLastOutcome(outcome);
      if (outcome.ok && !fromCamera) {
        setManualInput('');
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
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setCameraOpen(true);

      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      });

      if (!BarcodeDetectorCtor) {
        setInfoMsg(
          'الكاميرا تعمل الآن، لكن قراءة QR التلقائية غير مدعومة في هذا المتصفح؛ استخدم رفع صورة QR أو الإدخال اليدوي.'
        );
        return;
      }

      const detector = new BarcodeDetectorCtor({ formats: ['qr_code'] });
      const scanFrame = async () => {
        if (!videoRef.current || !streamRef.current) return;
        if (videoRef.current.readyState >= 2 && !processingRef.current) {
          try {
            const codes = await detector.detect(videoRef.current);
            const raw = codes[0]?.rawValue?.trim();
            if (raw) {
              setManualInput(raw);
              await processScannedValue(raw, true);
            }
          } catch {
            // Continue scanning next frame
          }
        }
        rafRef.current = requestAnimationFrame(() => {
          void scanFrame();
        });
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

    if (!BarcodeDetectorCtor) {
      setInfoMsg('قراءة QR من الصور غير مدعومة في هذا المتصفح؛ أدخل الرمز يدوياً أدناه.');
      return;
    }

    try {
      const bitmap = await createImageBitmap(file);
      const detector = new BarcodeDetectorCtor({ formats: ['qr_code'] });
      const detected = await detector.detect(bitmap);
      const raw = detected[0]?.rawValue?.trim();
      if (!raw) {
        setInfoMsg('لم يُعثر على رمز QR واضح في هذه الصورة.');
        return;
      }
      setManualInput(raw);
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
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
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0284C7] text-white text-xs font-semibold hover:bg-[#0369A1] transition-colors whitespace-nowrap"
            >
              <Camera className="w-3.5 h-3.5" aria-hidden="true" />
              <span>مسح بالكاميرا</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={stopCamera}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#B91C1C] text-white text-xs font-semibold whitespace-nowrap"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              <span>إيقاف الكاميرا</span>
            </button>
          )}

          <label className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A] text-xs font-semibold hover:border-[#0284C7] cursor-pointer whitespace-nowrap">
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
        <div className="rounded-xl overflow-hidden border border-[#0284C7] bg-[#0F172A] p-2 space-y-1.5">
          <video
            ref={videoRef}
            playsInline
            muted
            className="w-full max-h-52 rounded-lg object-cover"
          />
          <div className="text-[11px] text-[#CBD5E1] text-center">
            وجّه رمز QR على بطاقة الطالب أو المشارك نحو الكاميرا للتحضير الفوري.
          </div>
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
          className="flex-1 rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-mono-tabular text-left focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
        />
        <button
          type="submit"
          disabled={busy || !manualInput.trim()}
          className="min-h-[38px] inline-flex items-center justify-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-[#1E293B] disabled:opacity-50 whitespace-nowrap"
        >
          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{busy ? 'جارٍ التحقق...' : 'تحضير بالرمز'}</span>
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
            lastOutcome.ok
              ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#047857]'
              : 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]'
          }`}
        >
          {lastOutcome.message}
        </div>
      )}
    </div>
  );
}
