import { AlertTriangle, HelpCircle, X } from 'lucide-react';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'primary' | 'danger';
}

type ConfirmFn = (options: ConfirmOptions) => Promise<boolean>;

const ConfirmDialogContext = createContext<ConfirmFn | null>(null);

export function ConfirmDialogProvider({ children }: { children: ReactNode }) {
  const [pending, setPending] = useState<ConfirmOptions | null>(null);
  const resolverRef = useRef<((value: boolean) => void) | null>(null);

  const settle = useCallback((accepted: boolean) => {
    const resolve = resolverRef.current;
    resolverRef.current = null;
    setPending(null);
    if (resolve) {
      resolve(accepted);
    }
  }, []);

  const confirm = useCallback<ConfirmFn>((options) => {
    if (resolverRef.current) {
      resolverRef.current(false);
      resolverRef.current = null;
    }
    return new Promise<boolean>((resolve) => {
      resolverRef.current = resolve;
      setPending(options);
    });
  }, []);

  useEffect(() => {
    if (!pending) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        settle(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [pending, settle]);

  const isDanger = pending?.tone === 'danger';

  return (
    <ConfirmDialogContext.Provider value={confirm}>
      {children}
      {pending && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-[#0F172A]/60 backdrop-blur-xs p-4"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="itsu-confirm-title"
          aria-describedby="itsu-confirm-message"
          onClick={() => settle(false)}
        >
          <div
            className="w-full max-w-md bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between gap-3 bg-[#F8FAFC]">
              <div className="flex items-center gap-2.5">
                {isDanger ? (
                  <AlertTriangle className="w-5 h-5 text-[#B91C1C] shrink-0" aria-hidden="true" />
                ) : (
                  <HelpCircle className="w-5 h-5 text-[#0284C7] shrink-0" aria-hidden="true" />
                )}
                <h2
                  id="itsu-confirm-title"
                  className="font-display text-base font-bold text-[#0F172A]"
                >
                  {pending.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => settle(false)}
                className="p-1.5 rounded-lg text-[#475569] hover:bg-white hover:text-[#0F172A] transition-colors"
                aria-label="إغلاق رسالة التأكيد"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <p
                id="itsu-confirm-message"
                className="text-sm text-[#334155] leading-relaxed"
              >
                {pending.message}
              </p>

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#E2E8F0]">
                <button
                  type="button"
                  onClick={() => settle(false)}
                  className="px-4 py-2 rounded-lg border border-[#CBD5E1] bg-white text-xs font-semibold text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC] transition-colors"
                >
                  {pending.cancelLabel ?? 'إلغاء'}
                </button>
                <button
                  type="button"
                  autoFocus
                  onClick={() => settle(true)}
                  className={`px-5 py-2 rounded-lg text-white text-xs font-semibold transition-colors ${
                    isDanger
                      ? 'bg-[#B91C1C] hover:bg-[#991B1B]'
                      : 'bg-[#047857] hover:bg-[#065F46]'
                  }`}
                >
                  {pending.confirmLabel ?? 'تأكيد التنفيذ'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </ConfirmDialogContext.Provider>
  );
}

export function useConfirm(): ConfirmFn {
  const ctx = useContext(ConfirmDialogContext);
  if (!ctx) {
    throw new Error('useConfirm must be used within ConfirmDialogProvider');
  }
  return ctx;
}
