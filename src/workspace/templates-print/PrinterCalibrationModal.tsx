/**
 * مساحة فريق الاتحاد · القوالب الرسمية والطباعة
 * أبرز الصادرات: PrinterCalibrationModal
 */
import { useRef } from 'react';
import { Printer, Ruler, X } from 'lucide-react';
import { useAccessibleDialog } from '../../hooks/useAccessibleDialog';
import { triggerIsolatedPrint } from '../../utils/media/printSystem';

interface PrinterCalibrationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function PrinterCalibrationModal({ isOpen, onClose }: PrinterCalibrationModalProps) {
  const calSheetRef = useRef<HTMLDivElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useAccessibleDialog(isOpen, dialogRef, onClose);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 print:hidden"
      role="dialog"
      aria-modal="true"
      aria-label="أداة معايرة أبعاد الطابعة"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-[#0E1C2F] border border-[#CBD5E1] dark:border-[#203959] rounded-2xl max-w-2xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-xl focus:outline-none"
      >
        <div className="px-4 py-3 border-b border-[#E2E8F0] dark:border-[#203959] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Ruler className="w-5 h-5 text-[#0284C7]" aria-hidden="true" />
            <div>
              <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                اختبار ومعايرة أبعاد الطابعة بالمليمتر
              </h3>
              <p className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                اطبع هذه الورقة وقس المربعات بمسطرة حقيقية للتأكد من دقة الطابعة 100% قبل الطباعة الجماعية.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#475569] dark:text-[#CBD5E1] hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="إغلاق"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto space-y-4">
          <div className="bg-[#EEF4FA] dark:bg-[#102238] border border-[#BAE6FD] dark:border-[#1E4468] rounded-xl p-3 text-xs text-[#0F172A] dark:text-[#E2E8F0] space-y-1.5">
            <p className="font-bold text-[#0369A1] dark:text-[#38BDF8]">إعدادات المتصفح الموصى بها عند ظهور نافذة الطباعة:</p>
            <ul className="list-disc pr-5 space-y-1 text-[11.5px]">
              <li>
                اضبط <strong>المقياس (Scale)</strong> على <strong>100%</strong> أو <strong>Actual Size</strong> (وتجنب خيار Fit to Printable Area).
              </li>
              <li>
                فعّل خيار <strong>Background Graphics / رسومات الخلفية</strong> لظهور ألوان الهوية والبطاقات بوضوح.
              </li>
              <li>
                للطابعات البلاستيكية (CR80)، اختر مقاس الورق <strong>CR80 (85.6 × 54 مم)</strong> وألغِ الهوامش بالكامل (Margins: None).
              </li>
            </ul>
          </div>

          <div className="overflow-x-auto border border-[#CBD5E1] dark:border-[#203959] rounded-xl p-4 bg-white">
            <div
              ref={calSheetRef}
              className="itsu-keep-light bg-white text-[#0F172A] space-y-5 p-3"
            >
              <div className="flex items-center justify-between border-b-2 border-[#0F172A] pb-2">
                <div>
                  <h4 className="text-base font-extrabold">ورقة فحص ومعايرة المقياس القياسي (ITSU Print Calibration)</h4>
                  <p className="text-[11px] text-[#475569]">
                    يجب أن يساوي المربع الأول 10 سم × 10 سم تماماً، والإطار الثاني 8.56 سم × 5.4 سم.
                  </p>
                </div>
                <span className="font-mono-tabular text-xs font-bold bg-[#EEF4FA] px-2.5 py-1 rounded border border-[#CBD5E1]">
                  SCALE: 100%
                </span>
              </div>

              <div className="flex flex-wrap items-start gap-6">
                <div>
                  <p className="text-xs font-bold mb-1.5">1) مربع قياس الورق (100 مم × 100 مم)</p>
                  <div
                    className="border-2 border-[#0F172A] relative flex flex-col items-center justify-center bg-[#F8FAFC]"
                    style={{ width: '100mm', height: '100mm' }}
                  >
                    <div
                      dir="ltr"
                      className="absolute top-0 inset-x-0 flex justify-between px-1 text-[9px] font-mono-tabular text-[#0284C7]"
                    >
                      <span>0</span>
                      <span>25mm</span>
                      <span>50mm</span>
                      <span>75mm</span>
                      <span>100mm</span>
                    </div>
                    <span dir="ltr" className="font-mono-tabular text-sm font-extrabold">
                      100 mm × 100 mm
                    </span>
                    <span className="text-[10px] text-[#475569] mt-1">10.0 سم × 10.0 سم</span>
                  </div>
                </div>

                <div>
                  <p className="text-xs font-bold mb-1.5">2) إطار البطاقة القياسي CR80 (85.6 × 54 مم)</p>
                  <div
                    className="border-2 border-dashed border-[#0284C7] rounded-[3.18mm] relative flex flex-col items-center justify-center bg-[#F0F9FF]"
                    style={{ width: '85.6mm', height: '54mm' }}
                  >
                    <span dir="ltr" className="font-mono-tabular text-xs font-extrabold text-[#0369A1]">
                      CR80: 85.6 mm × 54.0 mm
                    </span>
                    <span className="text-[10px] text-[#475569] mt-1">طابق بطاقة بلاستيكية فوق هذا الإطار للتحقق</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="px-4 py-3 border-t border-[#E2E8F0] dark:border-[#203959] flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-medium text-[#475569] dark:text-[#94A3B8]">
            مرجع CR80: <span className="font-mono-tabular">85.6 × 54 مم</span> · المقياس 100% دون هوامش
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-semibold text-[#475569] dark:text-[#CBD5E1]"
            >
              إغلاق
            </button>
            <button
              type="button"
              onClick={() => triggerIsolatedPrint(calSheetRef.current, 'a4-portrait')}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] text-white text-xs font-bold"
            >
              <Printer className="w-4 h-4" aria-hidden="true" />
              <span>طباعة ورقة المعايرة (A4)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
