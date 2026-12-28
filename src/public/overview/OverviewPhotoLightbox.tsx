/**
 * بوابة الطلبة العامة · الصفحة الرئيسية والترحيب
 * أبرز الصادرات: OverviewPhotoLightbox
 */
import { X } from 'lucide-react';
import { useRef } from 'react';
import { useAccessibleDialog } from '../../hooks/useAccessibleDialog';
import type { MediaPhoto } from '../../types/itsu';

interface OverviewPhotoLightboxProps {
  photo: MediaPhoto | null;
  onClose: () => void;
}

export function OverviewPhotoLightbox({ photo, onClose }: OverviewPhotoLightboxProps) {
  const lightboxRef = useRef<HTMLDivElement>(null);
  useAccessibleDialog(Boolean(photo), lightboxRef, onClose);

  if (!photo) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#0F172A]/75 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lightbox-photo-title"
      onClick={onClose}
    >
      <div
        ref={lightboxRef}
        className="itsu-sheet-enter itsu-surface-card border rounded-t-2xl sm:rounded-xl max-w-3xl w-full overflow-hidden pb-[env(safe-area-inset-bottom)] sm:pb-0"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="w-10 h-1 rounded-full bg-[#CBD5E1] mx-auto mt-2.5 sm:hidden"
          aria-hidden="true"
        />
        <div className="flex items-center justify-between px-5 sm:px-6 py-3.5 sm:py-4 border-b itsu-border-theme">
          <div>
            <div className="text-xs font-semibold itsu-accent-text">{photo.projectTag}</div>
            <h3
              id="lightbox-photo-title"
              className="font-display text-base sm:text-lg font-bold itsu-primary-text"
            >
              {photo.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg itsu-neutral-text hover:bg-[var(--itsu-primary-soft,#F8FAFC)] itsu-primary-text"
            aria-label="إغلاق عرض الصورة"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="itsu-primary-bg flex items-center justify-center max-h-[55dvh] sm:max-h-[60vh] overflow-hidden">
          <img
            src={photo.imageDataUrl}
            alt={photo.title}
            referrerPolicy="no-referrer"
            className="w-full h-full max-h-[55dvh] sm:max-h-[60vh] object-contain"
          />
        </div>
        <div className="p-5 sm:p-6 space-y-3">
          <p className="text-sm itsu-primary-text leading-relaxed">{photo.caption}</p>
          <div className="flex items-center justify-between text-[13px] itsu-neutral-text pt-3 border-t itsu-border-theme">
            <span>عدسة وتوثيق: {photo.uploaderName}</span>
            <span className="font-mono-tabular">{(photo.createdAt || '').slice(0, 10)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
