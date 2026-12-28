/**
 * الأساس المشترك · عناصر الواجهة المشتركة
 * أبرز الصادرات: ConfirmOptions، ConfirmDialogProvider، useConfirm
 */
import { AlertTriangle, HelpCircle, X } from 'lucide-react';
import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useAccessibleDialog } from '../../hooks/useAccessibleDialog';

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
  const dialogPanelRef = useRef<HTMLDivElement>(null);

  const settle = useCallback((accepted: boolean) => {
    const resolve = resolverRef.current;
    resolverRef.current = null;
    setPending(null);
    if (resolve) {
      resolve(accepted);
    }
  }, []);

  const dismiss = useCallback(() => settle(false), [settle]);

  useAccessibleDialog(Boolean(pending), dialogPanelRef, dismiss);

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

  const isDanger = pending?.tone === 'danger';

  return (
    <ConfirmDialogContext.Provider value={confirm}>
      {children}
      {pending && (
        <div
          className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-[#0F172A]/60 backdrop-blur-xs p-0 sm:p-4"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="itsu-confirm-title"
          aria-describedby="itsu-confirm-message"
          onClick={dismiss}
        >
          <div
            ref={dialogPanelRef}
            tabIndex={-1}
            className="itsu-sheet-enter w-full sm:max-w-md bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-t-2xl sm:rounded-2xl overflow-hidden shadow-xl pb-[env(safe-area-inset-bottom)] sm:pb-0 focus:outline-none"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-[#CBD5E1] dark:bg-[#334155] mx-auto mt-2.5 sm:hidden" aria-hidden="true" />
            <div className="px-5 sm:px-6 py-3.5 sm:py-4 border-b border-[#E2E8F0] dark:border-[#203959] flex items-center justify-between gap-3 bg-[#F8FAFC] dark:bg-[#102238]">
              <div className="flex items-center gap-2.5">
                {isDanger ? (
                  <AlertTriangle className="w-5 h-5 text-[#B91C1C] dark:text-[#FCA5A5] shrink-0" aria-hidden="true" />
                ) : (
                  <HelpCircle className="w-5 h-5 text-[#0284C7] dark:text-[#38BDF8] shrink-0" aria-hidden="true" />
                )}
                <h2
                  id="itsu-confirm-title"
                  className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]"
                >
                  {pending.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => settle(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[#475569] dark:text-[#94A3B8] hover:bg-white dark:hover:bg-[#162840] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] transition-colors"
                aria-label="إغلاق رسالة التأكيد"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-5">
              <p
                id="itsu-confirm-message"
                className="text-sm text-[#334155] dark:text-[#CBD5E1] leading-relaxed"
              >
                {pending.message}
              </p>

              <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center sm:justify-end gap-2.5 pt-2 border-t border-[#E2E8F0] dark:border-[#203959]">
                <button
                  type="button"
                  onClick={() => settle(false)}
                  className="min-h-[44px] px-4 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#102238] text-xs font-semibold text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] hover:bg-[#F8FAFC] dark:hover:bg-[#162840] transition-colors"
                >
                  {pending.cancelLabel ?? 'إلغاء'}
                </button>
                <button
                  type="button"
                  autoFocus
                  onClick={() => settle(true)}
                  className={`min-h-[44px] px-5 py-2 rounded-lg text-white text-xs font-semibold transition-colors ${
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
