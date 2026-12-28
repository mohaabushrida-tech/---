/**
 * الأساس المشترك · عناصر الواجهة المشتركة
 * أبرز الصادرات: ToastTone، ToastOptions، useToast، ToastProvider
 */
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

export type ToastTone = 'success' | 'error' | 'info';

export interface ToastOptions {
  title: string;
  description?: string;
  tone?: ToastTone;
  durationMs?: number;
}

interface ToastItem extends ToastOptions {
  id: string;
  tone: ToastTone;
}

interface ToastContextValue {
  showToast: (options: ToastOptions) => void;
  success: (title: string, description?: string) => void;
  error: (title: string, description?: string) => void;
  info: (title: string, description?: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return ctx;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timersRef = useRef<Map<string, number>>(new Map());

  const dismiss = useCallback((id: string) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    (options: ToastOptions) => {
      const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const tone: ToastTone = options.tone ?? 'info';
      const durationMs = options.durationMs ?? 4200;

      setToasts((prev) => [...prev.slice(-3), { ...options, id, tone }]);

      const timer = window.setTimeout(() => {
        dismiss(id);
      }, durationMs);
      timersRef.current.set(id, timer);
    },
    [dismiss]
  );

  const value = useMemo<ToastContextValue>(
    () => ({
      showToast,
      success: (title: string, description?: string) =>
        showToast({ title, description, tone: 'success' }),
      error: (title: string, description?: string) =>
        showToast({ title, description, tone: 'error', durationMs: 5500 }),
      info: (title: string, description?: string) =>
        showToast({ title, description, tone: 'info' }),
    }),
    [showToast]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="fixed bottom-20 lg:bottom-4 left-4 right-4 sm:right-auto sm:left-6 sm:w-[380px] z-[90] flex flex-col gap-2 pointer-events-none print:hidden"
      >
        {toasts.map((toast) => {
          const isSuccess = toast.tone === 'success';
          const isError = toast.tone === 'error';
          const borderAccent = isSuccess
            ? 'border-[#10B981]/50 bg-[#0F172A] text-white'
            : isError
              ? 'border-[#EF4444]/60 bg-[#7F1D1D] text-white'
              : 'border-[#38BDF8]/50 bg-[#0F172A] text-white';

          return (
            <div
              key={toast.id}
              role="status"
              className={`pointer-events-auto rounded-lg border px-4 py-3 shadow-lg flex items-start justify-between gap-3 text-xs leading-relaxed ${borderAccent}`}
            >
              <div className="flex items-start gap-2.5 min-w-0">
                {isSuccess ? (
                  <CheckCircle2 className="w-4 h-4 text-[#34D399] shrink-0 mt-0.5" aria-hidden="true" />
                ) : isError ? (
                  <AlertCircle className="w-4 h-4 text-[#FCA5A5] shrink-0 mt-0.5" aria-hidden="true" />
                ) : (
                  <Info className="w-4 h-4 text-[#7DD3FC] shrink-0 mt-0.5" aria-hidden="true" />
                )}
                <div className="min-w-0">
                  <div className="font-bold text-white">{toast.title}</div>
                  {toast.description && (
                    <div className="text-white/85 mt-0.5">{toast.description}</div>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => dismiss(toast.id)}
                className="min-h-[40px] min-w-[40px] -m-1.5 flex items-center justify-center rounded-md text-white/80 hover:text-white shrink-0"
                aria-label="إغلاق الإشعار"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
