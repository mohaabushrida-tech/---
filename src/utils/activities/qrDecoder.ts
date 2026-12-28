/**
 * المنطق المساعد · الفعاليات والمبادرات والحضور
 * أبرز الصادرات: NativeBarcodeDetector، createNativeQrDetector، openEnvironmentCameraStream، decodeQrWithJsQr، decodeQrFromVideoFrame
 */
import jsQR from 'jsqr';

export interface NativeBarcodeDetector {
  detect: (source: ImageBitmapSource) => Promise<{ rawValue?: string }[]>;
}

type BarcodeDetectorConstructor = new (opts?: {
  formats?: string[];
}) => NativeBarcodeDetector;

export function createNativeQrDetector(): NativeBarcodeDetector | null {
  if (typeof window === 'undefined') return null;
  const Ctor = (
    window as unknown as {
      BarcodeDetector?: BarcodeDetectorConstructor;
    }
  ).BarcodeDetector;
  if (!Ctor) return null;
  try {
    return new Ctor({ formats: ['qr_code'] });
  } catch {
    return null;
  }
}

export async function openEnvironmentCameraStream(): Promise<MediaStream> {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error('CAMERA_UNSUPPORTED');
  }
  try {
    return await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' } },
    });
  } catch {
    return await navigator.mediaDevices.getUserMedia({ video: true });
  }
}

export function decodeQrWithJsQr(
  source: HTMLVideoElement | ImageBitmap,
  canvas: HTMLCanvasElement,
  width: number,
  height: number,
  maxWidth: number = 640
): string | null {
  if (width <= 0 || height <= 0) return null;
  const scale = width > maxWidth ? maxWidth / width : 1;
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
}

export async function decodeQrFromVideoFrame(
  video: HTMLVideoElement,
  canvas: HTMLCanvasElement,
  nativeDetector: NativeBarcodeDetector | null
): Promise<string | null> {
  if (video.readyState < 2 || video.videoWidth <= 0 || video.videoHeight <= 0) {
    return null;
  }
  if (nativeDetector) {
    try {
      const codes = await nativeDetector.detect(video);
      const raw = codes[0]?.rawValue?.trim();
      if (raw) return raw;
    } catch {
      // Fallback to jsQR cleanly on unsupported sources
    }
  }
  return decodeQrWithJsQr(video, canvas, video.videoWidth, video.videoHeight);
}

export async function decodeQrFromImageFile(
  file: File,
  canvas?: HTMLCanvasElement
): Promise<string | null> {
  const detector = createNativeQrDetector();
  const targetCanvas = canvas ?? document.createElement('canvas');
  const bitmap = await createImageBitmap(file);
  try {
    if (detector) {
      try {
        const detected = await detector.detect(bitmap);
        const raw = detected[0]?.rawValue?.trim();
        if (raw) return raw;
      } catch {
        // Fallback to jsQR
      }
    }
    return decodeQrWithJsQr(bitmap, targetCanvas, bitmap.width, bitmap.height, 960);
  } finally {
    bitmap.close?.();
  }
}
