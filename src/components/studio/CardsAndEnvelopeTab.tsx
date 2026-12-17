import { Camera, Download, Eye, FileText, Printer } from 'lucide-react';
import { useRef, useState, type ChangeEvent } from 'react';
import type { BrandIdentityConfig } from '../../types/itsu';
import { buildCardSerialQrPayload } from '../../utils/cardVerification';
import { resolveIssuedYearLabel } from '../../utils/metrics';
import { downloadCr80CardPng, triggerIsolatedPrint } from '../../utils/printSystem';
import { useConfirm } from '../ConfirmDialog';
import { DocumentPreviewModal } from '../DocumentPreviewModal';
import { ItsuLogo, ItsuMark, QrCodeSvg } from '../ItsuBrand';

interface CardsAndEnvelopeTabProps {
  brandIdentity?: BrandIdentityConfig;
  activeTermLabel?: string;
  onFeedback?: (message: string) => void;
}

export function CardsAndEnvelopeTab({
  brandIdentity,
  activeTermLabel,
  onFeedback,
}: CardsAndEnvelopeTabProps = {}) {
  const confirm = useConfirm();
  const unionName = brandIdentity?.unionName?.trim() || 'اتحاد طلبة كلية تقنية المعلومات';
  const unionCode = brandIdentity?.unionCode?.trim() || 'ITSU';
  const universityName = brandIdentity?.universityLabel?.trim() || 'جامعة سبها';
  const officialEmail = brandIdentity?.officialEmail?.trim() || 'itsu@fit.sebhau.edu.ly';
  const defaultTerm = activeTermLabel?.trim() || '2026 / 2027';

  // ID Card (85.6x54mm) State
  const [idBadgeCode, setIdBadgeCode] = useState('ID-018');
  const [idHolderName, setIdHolderName] = useState('طارق الغرياني');
  const [idHolderRole, setIdHolderRole] = useState('رئيس اللجنة التقنية والتطوير الرقمي');
  const [idYear, setIdYear] = useState(defaultTerm);
  const [idPhotoDataUrl, setIdPhotoDataUrl] = useState<string>('');
  const [idQrData, setIdQrData] = useState(() => buildCardSerialQrPayload('ID-018'));
  const [idQrManuallyEdited, setIdQrManuallyEdited] = useState(false);
  const [cardPrintSide, setCardPrintSide] = useState<'both' | 'front' | 'back'>('both');

  // DL Envelope (220x110mm) State
  const [envRecipient, setEnvRecipient] = useState('السيد / عميد كلية تقنية المعلومات — جامعة سبها');
  const [envDeptLabel, setEnvDeptLabel] = useState('كلية تقنية المعلومات · جامعة سبها');
  const [envRefNumber, setEnvRefNumber] = useState('ITSU-ENV-2026-01');
  const [envDateLabel, setEnvDateLabel] = useState(() =>
    new Date().toLocaleDateString('ar-LY', { year: 'numeric', month: 'long', day: 'numeric' })
  );
  const [envPriority, setEnvPriority] = useState<'عادي' | 'عاجل' | 'سري'>('عادي');

  // Full Preview Modals
  const [cardPreviewOpen, setCardPreviewOpen] = useState(false);
  const [envelopePreviewOpen, setEnvelopePreviewOpen] = useState(false);

  const idCardRef = useRef<HTMLDivElement>(null);
  const idCardBackRef = useRef<HTMLDivElement>(null);
  const dlEnvelopeRef = useRef<HTMLDivElement>(null);

  const spineYear = resolveIssuedYearLabel(idYear);

  const handlePhotoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setIdPhotoDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handlePrintIdCard = async (mode: 'cr80-card' | 'cr80-sheet') => {
    const confirmed = await confirm({
      title: mode === 'cr80-card' ? 'طباعة بطاقة التعريف CR80 (85.6×54 مم)' : 'تجميع على ورقة A4 للقص (اختياري)',
      message:
        mode === 'cr80-card'
          ? 'سيتم إعداد الصفحة بمقاس البطاقة البلاستيكية الفعلي (85.6 × 54 مم) مباشرة دون فرض ورقة A4.'
          : 'سيتم ترتيب البطاقة بأبعادها الحقيقية (85.6 × 54 مم) على ورقة A4 للقص اليدوي.',
      confirmLabel: 'متابعة للطباعة / PDF',
    });
    if (!confirmed) return;
    triggerIsolatedPrint(idCardRef.current, mode);
  };

  const handleExportCardPng = async (side: 'front' | 'back') => {
    const qrSvg = idCardBackRef.current?.querySelector('svg[data-qr="1"], svg:last-of-type') as
      | SVGSVGElement
      | null;
    const ok = await downloadCr80CardPng({
      side,
      filename: `${unionCode}-CommitteeCard-${idBadgeCode}-${side}`,
      fullName: idHolderName,
      roleTitle: idHolderRole,
      department: 'اللجان التنفيذية',
      studentId: idBadgeCode,
      cardNumber: idBadgeCode,
      academicTerm: `عضوية لجان · ${idYear}`,
      unionName,
      universityName,
      email: officialEmail,
      photoDataUrl: idPhotoDataUrl || undefined,
      qrSvgElement: qrSvg,
    });
    if (ok && onFeedback) {
      onFeedback(`تم تصدير ${side === 'front' ? 'الوجه الأمامي' : 'الوجه الخلفي'} لبطاقة اللجان بدقة 300 DPI.`);
    }
  };

  const handlePrintEnvelope = async (mode: 'dl-envelope' | 'a4-landscape') => {
    const confirmed = await confirm({
      title: mode === 'dl-envelope' ? 'طباعة الظرف الرسمي (DL)' : 'معاينة وحفظ PDF للظرف على A4',
      message:
        mode === 'dl-envelope'
          ? 'سيتم ضبط الطابعة على مقاس الظرف الرسمي DL (220 × 110 مم) دون أي تداخل مع الصفحة.'
          : 'سيتم توسيط الظرف بأبعاده القياسية (220 × 110 مم) داخل ورقة A4 أفقية للحفظ كملف PDF.',
      confirmLabel: 'متابعة للطباعة / PDF',
    });
    if (!confirmed) return;
    triggerIsolatedPrint(dlEnvelopeRef.current, mode);
  };

  const renderCardFront = () => (
    <div
      dir="rtl"
      className="itsu-cr80-print-page itsu-cr80-card-surface itsu-keep-light relative overflow-hidden rounded-xl border border-[#CBD5E1] bg-white w-full max-w-[360px] aspect-[85.6/54] flex"
    >
      {/* Compact Multi-Color Gradient Spine */}
      <div className="w-6 itsu-gradient-bg itsu-hex-grid text-white flex items-center justify-center shrink-0">
        <span
          className="font-mono-tabular text-[9px] font-bold tracking-[0.2em] text-[#10B981] whitespace-nowrap"
          style={{ writingMode: 'vertical-rl' }}
        >
          {unionCode} {spineYear}
        </span>
      </div>

      <div className="flex-1 min-w-0 p-2.5 sm:p-3 flex flex-col justify-between gap-1.5">
        <div className="flex items-start justify-between gap-2">
          <ItsuLogo
            variant="horizontal"
            appearance="color"
            compact
            brandName={unionName}
            brandCode={unionCode}
          />
          <span className="font-mono-tabular text-[10px] font-bold text-[#0369A1] bg-[#F8FAFC] border border-[#E2E8F0] px-1.5 py-0.5 rounded shrink-0">
            {idBadgeCode}
          </span>
        </div>

        <div className="flex items-end justify-between gap-2.5 pt-2 border-t border-[#E2E8F0]/80">
          {idPhotoDataUrl ? (
            <img
              src={idPhotoDataUrl}
              alt={idHolderName}
              className="w-11 h-14 rounded-md object-cover border border-[#CBD5E1] shrink-0"
            />
          ) : (
            <div className="shrink-0 flex flex-col items-center justify-center rounded-md bg-[#EEF4FA] border border-[#BAE6FD] px-2 py-1.5 text-center">
              <span className="text-[8.5px] font-extrabold text-[#0369A1] leading-tight">بطاقة لجان</span>
              <span className="font-mono-tabular text-[8px] font-bold text-[#0F172A]">{unionCode}</span>
            </div>
          )}
          <div className="flex-1 min-w-0 space-y-0.5">
            <div className="font-display text-[13px] font-extrabold text-[#0F172A] truncate">
              {idHolderName}
            </div>
            <div className="text-[10px] font-semibold text-[#0369A1] line-clamp-2 leading-tight">
              {idHolderRole}
            </div>
            <div className="text-[9px] text-[#475569] truncate">
              {universityName} · {idYear}
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderCardBack = () => (
    <div
      dir="rtl"
      className="itsu-cr80-print-page itsu-cr80-card-surface itsu-gradient-bg itsu-hex-grid relative overflow-hidden rounded-xl border border-[#0F172A] text-white w-full max-w-[360px] aspect-[85.6/54] p-3 flex flex-col justify-between"
    >
      <div className="flex items-center justify-between gap-2 border-b border-white/20 pb-1">
        <div className="flex items-center gap-1.5">
          <ItsuMark appearance="mono-light" size={20} />
          <span className="font-display text-[10px] font-bold">بطاقة اللجان · الوجه الخلفي</span>
        </div>
        <span className="font-mono-tabular text-[9px] text-[#10B981]">{idBadgeCode}</span>
      </div>
      <div className="flex items-center justify-between gap-2.5">
        <div className="text-[8.5px] text-[#E2E8F0] leading-relaxed space-y-0.5">
          <div className="font-bold text-white">رمز التحقق من الصفة والعضوية</div>
          <div>
            {unionName} · {universityName}
          </div>
        </div>
        <div className="bg-white p-1 rounded-md shrink-0">
          <QrCodeSvg value={idQrData.trim() || buildCardSerialQrPayload(idBadgeCode)} size={46} />
        </div>
      </div>
      <div className="flex items-center justify-between text-[8px] font-mono-tabular text-[#BAE6FD] border-t border-white/20 pt-1">
        <span>{idYear}</span>
        <span dir="ltr">{officialEmail}</span>
      </div>
    </div>
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
      {/* ID Card Builder */}
      <section className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#203959] pb-3">
          <div>
            <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              بطاقة التعريف الرسمية للجان (85.6 × 54 مم)
            </h3>
            <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
              محاذاة محكمة بدون أي قص للشعار أو النصوص مع تصدير PNG بدقة 300 DPI.
            </p>
          </div>
          <span className="font-mono-tabular text-xs font-bold text-[#0369A1] dark:text-[#38BDF8]">CR80</span>
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs">
          <div>
            <label htmlFor="id-code" className="block font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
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
              className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-1.5 font-mono-tabular"
            />
          </div>
          <div>
            <label htmlFor="id-yr" className="block font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
              العام الجامعي
            </label>
            <input
              id="id-yr"
              type="text"
              value={idYear}
              onChange={(e) => setIdYear(e.target.value)}
              className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-1.5 font-mono-tabular"
            />
          </div>
          <div className="col-span-2">
            <label htmlFor="id-name" className="block font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
              الاسم الكامل
            </label>
            <input
              id="id-name"
              type="text"
              value={idHolderName}
              onChange={(e) => setIdHolderName(e.target.value)}
              className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-1.5"
            />
          </div>
          <div className="col-span-2">
            <label htmlFor="id-role" className="block font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
              الصفة واللجنة
            </label>
            <input
              id="id-role"
              type="text"
              value={idHolderRole}
              onChange={(e) => setIdHolderRole(e.target.value)}
              className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-1.5"
            />
          </div>

          <div className="col-span-2 flex flex-wrap items-center justify-between gap-2 pt-1">
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#102238] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] cursor-pointer">
              <Camera className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
              <span>{idPhotoDataUrl ? 'تغيير الصورة الشخصية' : 'إرفاق صورة شخصية (اختياري)'}</span>
              <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handlePhotoUpload} />
            </label>
            {idPhotoDataUrl && (
              <button
                type="button"
                onClick={() => setIdPhotoDataUrl('')}
                className="text-[11px] font-semibold text-[#B91C1C] hover:underline"
              >
                إزالة الصورة
              </button>
            )}
          </div>

          <div className="col-span-2 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="id-qr-data" className="font-semibold text-[#0F172A] dark:text-[#E2E8F0]">
                محتوى رمز QR في موضع البطاقة (يحمل الرقم التسلسلي للبطاقة)
              </label>
              <button
                type="button"
                onClick={() => {
                  setIdQrManuallyEdited(false);
                  setIdQrData(buildCardSerialQrPayload(idBadgeCode));
                }}
                className="text-[11px] font-semibold text-[#0369A1] dark:text-[#38BDF8] hover:underline"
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
              className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-1.5 font-mono-tabular text-left"
            />
          </div>
        </div>

        {/* Live Two-Sided CR80 Card Preview */}
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-1.5 bg-[#F8FAFC] dark:bg-[#102238] p-1 rounded-lg border border-[#E2E8F0] dark:border-[#203959] text-[11px]">
            {(
              [
                { id: 'both', label: 'الوجهان معاً' },
                { id: 'front', label: 'الأمامي فقط' },
                { id: 'back', label: 'الخلفي فقط' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setCardPrintSide(opt.id)}
                className={`py-1.5 px-2 rounded-md font-bold transition-colors ${
                  cardPrintSide === opt.id
                    ? 'bg-[#0284C7] text-white'
                    : 'text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div ref={idCardRef} className="itsu-cr80-print-stack flex flex-col items-center gap-3 py-1">
            {(cardPrintSide === 'both' || cardPrintSide === 'front') && renderCardFront()}
            {(cardPrintSide === 'both' || cardPrintSide === 'back') && (
              <div ref={idCardBackRef} className="w-full flex justify-center">
                {renderCardBack()}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setCardPreviewOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#047857] hover:bg-[#059669] text-white text-xs font-semibold"
            >
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              <span>معاينة كاملة</span>
            </button>
            <button
              type="button"
              onClick={() => void handlePrintIdCard('cr80-card')}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] text-white text-xs font-semibold hover:bg-[#1E293B] dark:hover:bg-[#0369A1]"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>طباعة CR80 (85.6×54 مم)</span>
            </button>
            <button
              type="button"
              onClick={() => void handlePrintIdCard('cr80-sheet')}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#102238] text-[#475569] dark:text-[#CBD5E1] text-xs font-semibold"
            >
              <FileText className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
              <span>شيت A4</span>
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void handleExportCardPng('front')}
              className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-[11px] font-semibold text-[#0F172A] dark:text-[#F1F5F9]"
            >
              <Download className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
              <span>PNG الأمامي (300 DPI)</span>
            </button>
            <button
              type="button"
              onClick={() => void handleExportCardPng('back')}
              className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-[11px] font-semibold text-[#0F172A] dark:text-[#F1F5F9]"
            >
              <Download className="w-3.5 h-3.5 text-[#047857]" aria-hidden="true" />
              <span>PNG الخلفي (300 DPI)</span>
            </button>
          </div>
        </div>
      </section>

      {/* Official DL Envelope Builder */}
      <section className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#203959] pb-3">
          <div>
            <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              الظرف الرسمي للمراسلات (DL 220 × 110 مم)
            </h3>
            <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
              باسم {universityName}، مع رقم الصادر ودرجة الأهمية وتوسيط تلقائي عند حفظ PDF.
            </p>
          </div>
          <span className="font-mono-tabular text-xs font-bold text-[#0369A1] dark:text-[#38BDF8]">DL 220×110</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <label htmlFor="env-ref" className="block font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
              الرقم الإشاري
            </label>
            <input
              id="env-ref"
              type="text"
              dir="ltr"
              value={envRefNumber}
              onChange={(e) => setEnvRefNumber(e.target.value)}
              className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-1.5 font-mono-tabular"
            />
          </div>
          <div>
            <label htmlFor="env-priority" className="block font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
              درجة الأولوية / السرية
            </label>
            <select
              id="env-priority"
              value={envPriority}
              onChange={(e) => setEnvPriority(e.target.value as 'عادي' | 'عاجل' | 'سري')}
              className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-1.5"
            >
              <option value="عادي">بريد رسمي عادي</option>
              <option value="عاجل">عاجل ومستعجل</option>
              <option value="سري">سري وشخصي</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="env-date" className="block font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
              تاريخ التصدير
            </label>
            <input
              id="env-date"
              type="text"
              value={envDateLabel}
              onChange={(e) => setEnvDateLabel(e.target.value)}
              className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-1.5"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="env-dept" className="block font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
              الجهة المرسلة (أسفل الظرف)
            </label>
            <input
              id="env-dept"
              type="text"
              value={envDeptLabel}
              onChange={(e) => setEnvDeptLabel(e.target.value)}
              className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-1.5"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="env-rec" className="block font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
              المستلم / الجهة المرسل إليها
            </label>
            <input
              id="env-rec"
              type="text"
              value={envRecipient}
              onChange={(e) => setEnvRecipient(e.target.value)}
              className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-1.5"
            />
          </div>
        </div>

        <div
          ref={dlEnvelopeRef}
          dir="rtl"
          className="itsu-dl-envelope-sheet itsu-keep-light relative rounded-xl border border-[#CBD5E1] bg-white p-5 aspect-[220/110] flex flex-col justify-between"
        >
          <div className="flex items-start justify-between gap-4">
            <ItsuLogo
              variant="horizontal"
              appearance="color"
              compact
              brandName={unionName}
              brandCode={unionCode}
            />
            <div className="text-left space-y-1">
              <div className="font-mono-tabular text-[10px] font-bold text-[#0369A1]">
                {envRefNumber}
              </div>
              <div className="text-[9.5px] text-[#64748B]">{envDateLabel}</div>
              {envPriority !== 'عادي' && (
                <span
                  className={`inline-block px-2 py-0.5 rounded text-[9.5px] font-extrabold border ${
                    envPriority === 'سري'
                      ? 'border-[#B91C1C] text-[#B91C1C] bg-[#FEF2F2]'
                      : 'border-[#B45309] text-[#B45309] bg-[#FFFBEB]'
                  }`}
                >
                  {envPriority}
                </span>
              )}
            </div>
          </div>

          <div className="py-1.5 px-4 border-r-2 border-[#0284C7] bg-[#F8FAFC] rounded-l text-right text-xs">
            <span className="text-[10px] text-[#64748B] block">يُسلم إلى:</span>
            <strong className="text-[#0F172A] text-sm">{envRecipient}</strong>
          </div>

          <div className="pt-2 border-t-2 border-[#0284C7] flex items-center justify-between text-[11px] text-[#475569]">
            <span>{envDeptLabel}</span>
            <span className="font-mono-tabular text-[#0369A1]" dir="ltr">
              {officialEmail}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setEnvelopePreviewOpen(true)}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg bg-[#047857] hover:bg-[#059669] text-white text-xs font-semibold"
          >
            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
            <span>معاينة الظرف</span>
          </button>
          <button
            type="button"
            onClick={() => void handlePrintEnvelope('dl-envelope')}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] text-white text-xs font-semibold hover:bg-[#1E293B] dark:hover:bg-[#0369A1]"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            <span>طباعة DL (220×110 مم)</span>
          </button>
          <button
            type="button"
            onClick={() => void handlePrintEnvelope('a4-landscape')}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#102238] text-[#0F172A] dark:text-[#F1F5F9] text-xs font-semibold"
          >
            <FileText className="w-3.5 h-3.5 text-[#0284C7]" aria-hidden="true" />
            <span>حفظ PDF / A4</span>
          </button>
        </div>
      </section>

      <DocumentPreviewModal
        isOpen={cardPreviewOpen}
        onClose={() => setCardPreviewOpen(false)}
        title={`معاينة بطاقة اللجان — ${idHolderName}`}
        paperState={{ format: 'cr80-card', custom: { widthMm: 85.6, heightMm: 54, marginMm: 0, scalePercent: 100 } }}
        onDownloadPng={() => void handleExportCardPng('front')}
        onPrint={() => triggerIsolatedPrint(idCardRef.current, 'cr80-card')}
      >
        <div className="flex flex-col items-center gap-4">
          {(cardPrintSide === 'both' || cardPrintSide === 'front') && renderCardFront()}
          {(cardPrintSide === 'both' || cardPrintSide === 'back') && renderCardBack()}
        </div>
      </DocumentPreviewModal>

      <DocumentPreviewModal
        isOpen={envelopePreviewOpen}
        onClose={() => setEnvelopePreviewOpen(false)}
        title={`معاينة الظرف الرسمي — ${envRefNumber}`}
        paperState={{ format: 'dl-envelope', custom: { widthMm: 220, heightMm: 110, marginMm: 5, scalePercent: 100 } }}
        onPrint={() => triggerIsolatedPrint(dlEnvelopeRef.current, 'dl-envelope')}
      >
        <div className="itsu-dl-envelope-sheet itsu-keep-light relative rounded-xl border border-[#CBD5E1] bg-white p-6 aspect-[220/110] flex flex-col justify-between">
          <div className="flex items-start justify-between gap-4">
            <ItsuLogo
              variant="horizontal"
              appearance="color"
              compact
              brandName={unionName}
              brandCode={unionCode}
            />
            <div className="text-left space-y-1">
              <div className="font-mono-tabular text-xs font-bold text-[#0369A1]">{envRefNumber}</div>
              <div className="text-[10px] text-[#64748B]">{envDateLabel}</div>
            </div>
          </div>
          <div className="py-2 px-4 border-r-2 border-[#0284C7] bg-[#F8FAFC] rounded-l text-right text-sm">
            <span className="text-xs text-[#64748B] block">يُسلم إلى:</span>
            <strong className="text-[#0F172A]">{envRecipient}</strong>
          </div>
          <div className="pt-2.5 border-t-2 border-[#0284C7] flex items-center justify-between text-xs text-[#475569]">
            <span>{envDeptLabel}</span>
            <span className="font-mono-tabular text-[#0369A1]" dir="ltr">{officialEmail}</span>
          </div>
        </div>
      </DocumentPreviewModal>
    </div>
  );
}

