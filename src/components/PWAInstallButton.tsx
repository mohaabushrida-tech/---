import { Download, Share, Smartphone, WifiOff, X } from 'lucide-react';
import { useState } from 'react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';
import { ItsuMark } from './ItsuBrand';

export function PWAInstallButton({ compact = false }: { compact?: boolean }) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={`inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A] hover:border-[#0284C7] hover:text-[#0369A1] font-semibold transition-colors whitespace-nowrap shrink-0 ${
          compact ? 'w-full px-3.5 py-2.5 text-sm' : 'px-3 py-2 text-xs'
        }`}
        aria-label="إضافة اختصار الموقع أو تثبيت التطبيق بأيقونة الاتحاد"
      >
        <Download className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
        <span>تثبيت الاختصار</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A] hover:border-[#0284C7] hover:text-[#0369A1] font-semibold transition-colors whitespace-nowrap shrink-0 ${
            compact ? 'w-full px-3.5 py-2.5 text-sm' : 'px-3 py-2 text-xs'
          }`}
        >
          <Smartphone className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
          <span>إضافة اختصار للجهاز</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="إضافة اختصار الموقع على iPhone أو iPad"
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0F172A]/50 p-0 sm:p-4"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="itsu-sheet-enter w-full sm:max-w-sm rounded-t-2xl sm:rounded-xl bg-white border border-[#E2E8F0] p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:pb-6 shadow-2xl space-y-4 text-right"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-10 h-1 rounded-full bg-[#CBD5E1] mx-auto -mt-2 mb-2 sm:hidden" aria-hidden="true" />
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <ItsuMark size={32} />
                  <h3 className="font-display text-base font-bold text-[#0F172A]">
                    إضافة اختصار بأيقونة ITSU
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[#475569] hover:bg-[#F8FAFC] border border-[#E2E8F0]"
                  aria-label="إغلاق نافذة التثبيت"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="text-xs text-[#475569] space-y-2 leading-relaxed list-decimal pr-4">
                <li>
                  اضغط على زر <strong className="text-[#0F172A] inline-flex items-center gap-1">المشاركة <Share className="w-3.5 h-3.5 inline text-[#0284C7]" /></strong> في متصفح Safari.
                </li>
                <li>
                  اختر <strong className="text-[#0F172A]">إضافة إلى الشاشة الرئيسية (Add to Home Screen)</strong> لتظهر أيقونة الاتحاد كاختصار مباشر.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full min-h-[44px] rounded-lg bg-[#0F172A] text-white py-2.5 text-xs font-semibold hover:bg-[#1E293B]"
              >
                حسناً
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 lg:bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg bg-[#0F172A] border border-[#334155] px-3.5 py-2 text-xs font-semibold text-white shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#10B981]" aria-hidden="true" />
      <span>وضع عدم الاتصال — يتم استخدام النسخة المحفوظة</span>
    </div>
  );
}
