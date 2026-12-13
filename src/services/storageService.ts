import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { auth, storage } from '../lib/firebase';
import { compressImageFileToDataUrl } from '../utils/imageCompression';

export type StorageUploadFolder =
  | 'media_gallery'
  | 'hero'
  | 'news'
  | 'member_photos'
  | 'lost_card_photos';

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
  const compressedDataUrl = await compressImageFileToDataUrl(file, {
    maxWidth: options?.maxWidth ?? 960,
    maxLength: options?.maxLength ?? 260000,
    initialQuality: options?.initialQuality ?? 0.84,
  });

  const uid = auth.currentUser?.uid || 'guest';
  const timeoutMs = options?.timeoutMs ?? 7000;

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
    // Graceful fallback to compressed data URL when Firebase Storage CORS/bucket is unavailable
  }

  return {
    url: compressedDataUrl,
    usedStorage: false,
    compressedDataUrl,
  };
}
