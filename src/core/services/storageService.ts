/**
 * الأساس المشترك · خدمات الاتصال بقاعدة البيانات
 * أبرز الصادرات: StorageUploadFolder، isHttpsImageUrl، uploadStrictImageToStorage، uploadImageToStorageOrDataUrl
 */
import { getDownloadURL, getStorage, ref, uploadBytes } from 'firebase/storage';
import { app, auth } from '../../lib/firebase';
import { compressImageFileToDataUrl } from '../../utils/media/imageCompression';

const storage = getStorage(app);

export type StorageUploadFolder =
  | 'media_gallery'
  | 'hero'
  | 'news'
  | 'member_photos'
  | 'lost_card_photos'
  | 'budget_receipts';

export function isHttpsImageUrl(value: string): boolean {
  const trimmed = value.trim();
  return /^https:\/\/\S+$/i.test(trimmed) && trimmed.length <= 1024;
}

function dataUrlToBlob(dataUrl: string): Blob {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) {
    throw new Error('Invalid image data URL');
  }
  const header = dataUrl.slice(0, commaIdx);
  const base64 = dataUrl.slice(commaIdx + 1);
  const mimeMatch = /^data:([^;]+);base64$/i.exec(header);
  const mime = mimeMatch?.[1] || 'image/jpeg';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

export async function uploadStrictImageToStorage(
  file: File,
  folder: StorageUploadFolder,
  options?: {
    maxWidth?: number;
    maxLength?: number;
    initialQuality?: number;
    timeoutMs?: number;
  }
): Promise<{ url: string; usedStorage: true }> {
  const compressedDataUrl = await compressImageFileToDataUrl(file, {
    maxWidth: options?.maxWidth ?? 1280,
    maxLength: options?.maxLength ?? 420000,
    initialQuality: options?.initialQuality ?? 0.85,
  });

  const uid = auth.currentUser?.uid || 'guest';
  const timeoutMs = options?.timeoutMs ?? 10000;
  const blob = dataUrlToBlob(compressedDataUrl);
  const rand = Math.random().toString(36).slice(2, 8);
  const objectRef = ref(storage, `uploads/${folder}/${uid}/${Date.now()}_${rand}.jpg`);

  const downloadUrl = await Promise.race<string>([
    (async () => {
      await uploadBytes(objectRef, blob, {
        contentType: blob.type || 'image/jpeg',
        cacheControl: 'public,max-age=31536000',
      });
      return await getDownloadURL(objectRef);
    })(),
    new Promise<never>((_, reject) => {
      window.setTimeout(() => reject(new Error('انتهت مهلة الرفع إلى التخزين السحابي')), timeoutMs);
    }),
  ]);

  if (!downloadUrl || !isHttpsImageUrl(downloadUrl)) {
    throw new Error('لم يُرجع التخزين السحابي رابط https صالح للصورة.');
  }

  return {
    url: downloadUrl,
    usedStorage: true,
  };
}

export async function uploadImageToStorageOrDataUrl(
  file: File,
  folder: StorageUploadFolder,
  options?: {
    maxWidth?: number;
    maxLength?: number;
    initialQuality?: number;
    timeoutMs?: number;
  }
): Promise<{ url: string; usedStorage: boolean; compressedDataUrl: string }> {
  const maxLength = Math.min(options?.maxLength ?? 180000, 220000);
  const compressedDataUrl = await compressImageFileToDataUrl(file, {
    maxWidth: options?.maxWidth ?? 960,
    maxLength,
    initialQuality: options?.initialQuality ?? 0.82,
  });

  const uid = auth.currentUser?.uid || 'guest';
  const timeoutMs = options?.timeoutMs ?? 8000;

  try {
    const blob = dataUrlToBlob(compressedDataUrl);
    const rand = Math.random().toString(36).slice(2, 8);
    const objectRef = ref(storage, `uploads/${folder}/${uid}/${Date.now()}_${rand}.jpg`);

    const downloadUrl = await Promise.race<string>([
      (async () => {
        await uploadBytes(objectRef, blob, {
          contentType: blob.type || 'image/jpeg',
          cacheControl: 'public,max-age=31536000',
        });
        return await getDownloadURL(objectRef);
      })(),
      new Promise<never>((_, reject) => {
        window.setTimeout(() => reject(new Error('Storage upload timed out')), timeoutMs);
      }),
    ]);

    if (downloadUrl && isHttpsImageUrl(downloadUrl)) {
      return {
        url: downloadUrl,
        usedStorage: true,
        compressedDataUrl,
      };
    }
  } catch {
    // Graceful fallback to strictly bounded compressed data URL when Firebase Storage CORS/bucket is unavailable
  }

  return {
    url: compressedDataUrl,
    usedStorage: false,
    compressedDataUrl,
  };
}
