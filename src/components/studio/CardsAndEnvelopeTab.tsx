import { FileText, Printer } from 'lucide-react';
import { useRef, useState } from 'react';
import { buildCardSerialQrPayload } from '../../utils/cardVerification';
import { triggerIsolatedPrint } from '../../utils/printSystem';
import { useConfirm } from '../ConfirmDialog';
import { ItsuLogo, QrCodeSvg } from '../ItsuBrand';

export function CardsAndEnvelopeTab() {
  const confirm = useConfirm();

  // ID Card (8.5x5.5) & DL Envelope State
  const [idBadgeCode, setIdBadgeCode] = useState('ID-018');
  const [idHolderName, setIdHolderName] = useState('طارق الغرياني');
  const [idHolderRole, setIdHolderRole] = useState('رئيس اللجنة التقنية والتطوير الرقمي');
  const [idYear, setIdYear] = useState('2026 / 2027');
  const [idQrData, setIdQrData] = useState(() => buildCardSerialQrPayload('ID-018'));
  const [idQrManuallyEdited, setIdQrManuallyEdited] = useState(false);
  const [envRecipient, setEnvRecipient] = useState('السيد / عميد كلية تقنية المعلومات — جامعة سبها');
  const [envDeptLabel, setEnvDeptLabel] = useState('كلية تقنية المعلومات · جامعة سبها');

  const idCardRef = useRef<HTMLDivElement>(null);
  const dlEnvelopeRef = useRef<HTMLDivElement>(null);

  const handlePrintIdCard = async (mode: 'cr80-card' | 'cr80-sheet') => {
    const confirmed = await confirm({
      title: mode === 'cr80-card' ? 'طباعة بطاقة التعريف (CR80)' : 'طباعة / حفظ PDF على ورقة A4',
      message:
        mode === 'cr80-card'
          ? 'سيتم إعداد الصفحة بمقاس البطاقة البلاستيكية الفعلي (85.6 × 54 مم) بدون هوامش أو قص.'
          : 'سيتم طباعة البطاقة أو حفظها كـ PDF بأبعادها الحقيقية (85.6 × 54 مم) على ورقة A4 مع حدود قص دقيقة.',
      confirmLabel: 'متابعة للطباعة / PDF',
    });
    if (!confirmed) return;
    triggerIsolatedPrint(idCardRef.current, mode);
  };

  const handlePrintEnvelope = async (mode: 'dl-envelope' | 'a4-landscape') => {
    const confirmed = await confirm({
      title: mode === 'dl-envelope' ? 'طباعة الظرف الرسمي (DL)' : 'معاينة وحفظ PDF للظرف على A4',
      message:
        mode === 'dl-envelope'
          ? 'سيتم ضبط الطابعة على مقاس الظرف الرسمي DL (220 × 110 مم) دون أي تداخل مع الصفحة.'
          : 'سيتم عرض الظرف كاملاً داخل ورقة A4 أفقية للحفظ كملف PDF أو الاعتماد.',
      confirmLabel: 'متابعة للطباعة / PDF',
    });
    if (!confirmed) return;
    triggerIsolatedPrint(dlEnvelopeRef.current, mode);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
      {/* ID Card Builder */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
          <div>
            <h3 className="font-display text-base font-bold text-[#0F172A]">
              بطاقة التعريف الرسمية للجان (85.6 × 54 مم)
            </h3>
            <p className="text-xs text-[#475569]">
              محاذاة محكمة بدون أي قص للشعار أو النصوص في الطباعة المباشرة أو PDF.
            </p>
          </div>
          <span className="font-mono-tabular text-xs font-bold text-[#0369A1]">CR80</span>
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs">
          <div>
            <label htmlFor="id-code" className="block font-semibold text-[#0F172A] mb-1">
              رقم البطاقة
            </label>
            <input
              id="id-code"
              type="text"
              value={idBadgeCode}
              onChange={(e) => {
                const nextCode = e.target.value;
                setIdBadgeCode(nextCode);
                if (!idQrManuallyEdited) {
                  setIdQrData(buildCardSerialQrPayload(nextCode));
                }
              }}
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-1.5 font-mono-tabular"
            />
          </div>
          <div>
            <label htmlFor="id-yr" className="block font-semibold text-[#0F172A] mb-1">
              العام الجامعي
            </label>
            <input
              id="id-yr"
              type="text"
              value={idYear}
              onChange={(e) => setIdYear(e.target.value)}
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-1.5 font-mono-tabular"
            />
          </div>
          <div className="col-span-2">
            <label htmlFor="id-name" className="block font-semibold text-[#0F172A] mb-1">
              الاسم الكامل
            </label>
            <input
              id="id-name"
              type="text"
              value={idHolderName}
              onChange={(e) => setIdHolderName(e.target.value)}
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-1.5"
            />
          </div>
          <div className="col-span-2">
            <label htmlFor="id-role" className="block font-semibold text-[#0F172A] mb-1">
              الصفة واللجنة
            </label>
            <input
              id="id-role"
              type="text"
              value={idHolderRole}
              onChange={(e) => setIdHolderRole(e.target.value)}
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-1.5"
            />
          </div>
          <div className="col-span-2 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="id-qr-data" className="font-semibold text-[#0F172A]">
                محتوى رمز QR في موضع البطاقة (يحمل الرقم التسلسلي للبطاقة)
              </label>
              <button
                type="button"
                onClick={() => {
                  setIdQrManuallyEdited(false);
                  setIdQrData(buildCardSerialQrPayload(idBadgeCode));
                }}
                className="text-[11px] font-semibold text-[#0369A1] hover:underline"
              >
                استخدام الرقم التسلسلي للبطاقة
              </button>
            </div>
            <input
              id="id-qr-data"
              type="text"
              dir="ltr"
              value={idQrData}
              onChange={(e) => {
                setIdQrManuallyEdited(true);
                setIdQrData(e.target.value);
              }}
              placeholder={buildCardSerialQrPayload(idBadgeCode || 'ID-018')}
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-1.5 font-mono-tabular text-left"
            />
            {idBadgeCode.trim() && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                {idQrData.trim().toUpperCase() === idBadgeCode.trim().toUpperCase() ? (
                  <span className="font-medium text-[#047857]">
                    يحمل رمز QR الرقم التسلسلي للبطاقة فقط ({idBadgeCode.trim()}) جاهزاً للمسح والتحقق.
                  </span>
                ) : idQrData.toUpperCase().includes(idBadgeCode.trim().toUpperCase()) ? (
                  <span className="font-medium text-[#047857]">
                    يحتوي رمز QR على الرقم التسلسلي للبطاقة ({idBadgeCode.trim()}).
                  </span>
                ) : (
                  <>
                    <span className="font-medium text-[#B45309]">
                      تنبيه: رمز QR المخصص لا يتضمن الرقم التسلسلي ({idBadgeCode.trim()}) حالياً.
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setIdQrManuallyEdited(false);
                        setIdQrData(buildCardSerialQrPayload(idBadgeCode));
                      }}
                      className="font-semibold text-[#0369A1] hover:underline"
                    >
                      تضمين الرقم التسلسلي الآن
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Live Unclipped CR80 Card Preview */}
        <div className="flex justify-center py-2">
          <div
            ref={idCardRef}
            dir="rtl"
            className="itsu-cr80-card-surface relative overflow-hidden rounded-xl border border-[#CBD5E1] bg-white w-full max-w-[340px] aspect-[85.6/54] flex"
          >
            {/* Compact Multi-Color Gradient Spine */}
            <div className="w-6 itsu-gradient-bg text-white flex items-center justify-center shrink-0">
              <span
                className="font-mono-tabular text-[9px] font-bold tracking-[0.2em] text-[#10B981] whitespace-nowrap"
                style={{ writingMode: 'vertical-rl' }}
              >
                ITSU 2026
              </span>
            </div>

            <div className="flex-1 min-w-0 p-3 flex flex-col justify-between">
              <div className="flex items-start justify-between gap-2">
                <ItsuLogo variant="horizontal" appearance="color" compact />
                <span className="font-mono-tabular text-[10px] font-bold text-[#0369A1] bg-[#F8FAFC] border border-[#E2E8F0] px-1.5 py-0.5 rounded shrink-0">
                  {idBadgeCode}
                </span>
              </div>

              <div className="flex items-end justify-between gap-2 pt-1.5 border-t border-[#F1F5F9]">
                <div className="min-w-0 space-y-0.5">
                  <div className="font-display text-[13px] font-extrabold text-[#0F172A] truncate">
                    {idHolderName}
                  </div>
                  <div className="text-[10px] font-semibold text-[#0369A1] truncate">
                    {idHolderRole}
                  </div>
                  <div className="text-[9px] text-[#475569] truncate">
                    جامعة سبها · {idYear}
                  </div>
                </div>
                <QrCodeSvg value={idQrData.trim() || buildCardSerialQrPayload(idBadgeCode)} size={44} />
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            onClick={() => void handlePrintIdCard('cr80-card')}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-[#1E293B]"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            <span>طباعة بمقاس البطاقة (CR80)</span>
          </button>
          <button
            type="button"
            onClick={() => void handlePrintIdCard('cr80-sheet')}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A] text-xs font-semibold hover:bg-[#F8FAFC]"
          >
            <FileText className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
            <span>حفظ PDF / طباعة A4</span>
          </button>
        </div>
      </section>

      {/* Official DL Envelope Builder */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
          <div>
            <h3 className="font-display text-base font-bold text-[#0F172A]">
              الظرف الرسمي للمراسلات (DL 220 × 110 مم)
            </h3>
            <p className="text-xs text-[#475569]">
              باسم جامعة سبها، مع خيار الطباعة بمقاس الظرف أو الحفظ بصيغة PDF.
            </p>
          </div>
          <span className="font-mono-tabular text-xs font-bold text-[#0369A1]">DL 220×110</span>
        </div>

        <div className="space-y-3 text-xs">
          <div>
            <label htmlFor="env-dept" className="block font-semibold text-[#0F172A] mb-1">
              الجهة المرسلة (أسفل الظرف)
            </label>
            <input
              id="env-dept"
              type="text"
              value={envDeptLabel}
              onChange={(e) => setEnvDeptLabel(e.target.value)}
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-1.5"
            />
          </div>
          <div>
            <label htmlFor="env-rec" className="block font-semibold text-[#0F172A] mb-1">
              المستلم / الجهة المرسل إليها
            </label>
            <input
              id="env-rec"
              type="text"
              value={envRecipient}
              onChange={(e) => setEnvRecipient(e.target.value)}
              className="w-full rounded-lg border border-[#CBD5E1] px-3 py-1.5"
            />
          </div>
        </div>

        <div
          ref={dlEnvelopeRef}
          dir="rtl"
          className="relative rounded-xl border border-[#CBD5E1] bg-white p-6 aspect-[220/110] flex flex-col justify-between"
        >
          <div className="flex items-start justify-between gap-4">
            <ItsuLogo variant="horizontal" appearance="color" compact />
            <div className="w-24 h-11 rounded-md border border-dashed border-[#CBD5E1] bg-[#F8FAFC] flex items-center justify-center text-[10px] text-[#64748B]">
              الطابع / الختم
            </div>
          </div>

          <div className="py-1 text-center text-xs font-semibold text-[#0F172A]">
            إلى: {envRecipient}
          </div>

          <div className="pt-2.5 border-t-2 border-[#0284C7] flex items-center justify-between text-[11px] text-[#475569]">
            <span>{envDeptLabel}</span>
            <span className="font-mono-tabular text-[#0369A1]" dir="ltr">
              itsu@fit.sebhau.edu.ly
            </span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            onClick={() => void handlePrintEnvelope('dl-envelope')}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-[#1E293B]"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            <span>طباعة بمقاس DL (220×110 مم)</span>
          </button>
          <button
            type="button"
            onClick={() => void handlePrintEnvelope('a4-landscape')}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A] text-xs font-semibold hover:bg-[#F8FAFC]"
          >
            <FileText className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
            <span>حفظ PDF / A4</span>
          </button>
        </div>
      </section>
    </div>
  );
}
