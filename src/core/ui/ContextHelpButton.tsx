/**
 * الأساس المشترك · عناصر الواجهة المشتركة
 * أبرز الصادرات: ContextHelpButton
 */
import { HelpCircle, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

interface ContextHelpButtonProps {
  title: string;
  summary: string;
  steps: string[];
  className?: string;
}

export function ContextHelpButton({
  title,
  summary,
  steps,
  className = '',
}: ContextHelpButtonProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className={`relative inline-flex ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={`دليل استخدام ${title}`}
        title={`مساعدة: ${title}`}
        className="min-h-[34px] min-w-[34px] px-2 inline-flex items-center justify-center gap-1 rounded-lg border border-[#CBD5E1] dark:border-[#294364] bg-white/85 dark:bg-[#0E1C2F] text-[#475569] dark:text-[#CBD5E1] hover:border-[#0284C7] hover:text-[#0369A1] dark:hover:text-[#38BDF8] text-xs font-bold transition-colors print:hidden"
      >
        <HelpCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span className="hidden sm:inline">مساعدة</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={`خطوات استخدام ${title}`}
          className="fixed sm:absolute left-4 right-4 sm:right-auto sm:left-0 top-auto bottom-20 sm:bottom-auto sm:top-full sm:mt-2 z-50 sm:w-80 rounded-xl border border-[#CBD5E1] dark:border-[#294364] bg-white dark:bg-[#0E1C2F] shadow-2xl p-4 text-right space-y-3 text-[#0F172A] dark:text-[#F1F5F9]"
        >
          <div className="flex items-start justify-between gap-2 pb-2 border-b border-[#E2E8F0] dark:border-[#203959]">
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-[#0369A1] dark:text-[#38BDF8]">
                دليل سريع للشاشة
              </div>
              <h3 className="font-display text-sm font-extrabold truncate">{title}</h3>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="إغلاق الدليل"
              className="min-h-[32px] min-w-[32px] inline-flex items-center justify-center rounded-lg text-[#64748B] hover:bg-[#F1F5F9] dark:hover:bg-[#13263E]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs text-[#475569] dark:text-[#CBD5E1] leading-relaxed">{summary}</p>
          <ol className="space-y-1.5 text-xs text-[#334155] dark:text-[#E2E8F0]">
            {steps.map((step, index) => (
              <li key={step} className="flex items-start gap-2 leading-relaxed">
                <span className="mt-0.5 w-4 h-4 rounded-full bg-[#E0F2FE] dark:bg-[#0C2A44] text-[#0369A1] dark:text-[#38BDF8] font-mono-tabular text-[10px] font-bold flex items-center justify-center shrink-0">
                  {index + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}
