/**
 * مساحة فريق الاتحاد · استوديو الإعلام والهوية البصرية
 * أبرز الصادرات: EmailSignatureTab
 */
import { Check, Copy } from 'lucide-react';
import { useState } from 'react';
import { OFFICIAL_PORTAL_DISPLAY } from '../../utils/media/cardVerification';
import { ItsuLogo } from '../../core/ui/ItsuBrand';

interface EmailSignatureTabProps {
  presidentName: string;
  onNotify: (msg: string) => void;
}

export function EmailSignatureTab({ presidentName, onNotify }: EmailSignatureTabProps) {
  const [sigName, setSigName] = useState(presidentName);
  const [sigRole, setSigRole] = useState('المكتب التنفيذي · كلية تقنية المعلومات');
  const [sigEmail, setSigEmail] = useState('itsu@fit.sebhau.edu.ly');
  const [sigDomain, setSigDomain] = useState(OFFICIAL_PORTAL_DISPLAY);
  const [sigLocation, setSigLocation] = useState('مبنى الأنشطة الطلابية · جامعة سبها');
  const [copiedSig, setCopiedSig] = useState<'html' | 'plain' | null>(null);

  const buildEmailSignatureHtml = () => {
    return `<table cellpadding="0" cellspacing="0" border="0" dir="rtl" style="font-family: 'IBM Plex Sans Arabic', Cairo, Arial, sans-serif; border-collapse: collapse; background: #ffffff; border: 1px solid #E2E8F0; border-radius: 10px;">
  <tr>
    <td style="padding: 16px 20px; border-left: 3px solid #0284C7; text-align: center; vertical-align: middle;">
      <div style="font-weight: 800; font-size: 16px; color: #0F172A;">اتحاد طلبة تقنية المعلومات</div>
      <div style="font-size: 11px; color: #475569; margin-top: 2px;">كلية تقنية المعلومات</div>
      <div style="font-family: monospace; font-size: 11px; font-weight: 700; color: #0284C7; letter-spacing: 2px; margin-top: 4px;">ITSU</div>
    </td>
    <td style="padding: 16px 22px; text-align: right; vertical-align: middle;">
      <div style="font-weight: 800; font-size: 15px; color: #0F172A;">${sigName}</div>
      <div style="font-size: 12px; font-weight: 600; color: #0369A1; margin-top: 2px;">${sigRole}</div>
      <div style="font-family: monospace; font-size: 11px; color: #475569; margin-top: 8px;" dir="ltr">${sigEmail} · ${sigDomain}</div>
      <div style="font-size: 11px; color: #64748B; margin-top: 3px;">${sigLocation}</div>
    </td>
  </tr>
</table>`;
  };

  const buildEmailSignaturePlain = () =>
    `${sigName}\n${sigRole}\n${sigEmail} | ${sigDomain}\n${sigLocation}`;

  const handleCopySignature = async (type: 'html' | 'plain') => {
    const content = type === 'html' ? buildEmailSignatureHtml() : buildEmailSignaturePlain();
    try {
      await navigator.clipboard.writeText(content);
      setCopiedSig(type);
      onNotify(
        type === 'html'
          ? 'تم نسخ كود التوقيع الموحد (HTML) جاهزاً للصق في إعدادات البريد.'
          : 'تم نسخ التوقيع النصي للبريد الإلكتروني.'
      );
      setTimeout(() => setCopiedSig(null), 2200);
    } catch {
      onNotify('تعذر النسخ التلقائي؛ يمكنك نسخ الكود من المعاينة.');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-5 bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-6 space-y-3 text-xs">
        <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] pb-2 border-b border-[#E2E8F0] dark:border-[#203959]">
          بيانات التوقيع الموحد للبريد الإلكتروني
        </h3>
        <div>
          <label htmlFor="sig-name" className="block font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
            الاسم الكامل
          </label>
          <input
            id="sig-name"
            type="text"
            value={sigName}
            onChange={(e) => setSigName(e.target.value)}
            className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-1.5"
          />
        </div>
        <div>
          <label htmlFor="sig-role" className="block font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
            الصفة والكلية
          </label>
          <input
            id="sig-role"
            type="text"
            value={sigRole}
            onChange={(e) => setSigRole(e.target.value)}
            className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-1.5"
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="sig-email" className="block font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
              البريد الإلكتروني
            </label>
            <input
              id="sig-email"
              type="text"
              dir="ltr"
              value={sigEmail}
              onChange={(e) => setSigEmail(e.target.value)}
              className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-1.5 font-mono-tabular"
            />
          </div>
          <div>
            <label htmlFor="sig-dom" className="block font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
              الموقع
            </label>
            <input
              id="sig-dom"
              type="text"
              dir="ltr"
              value={sigDomain}
              onChange={(e) => setSigDomain(e.target.value)}
              className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-1.5 font-mono-tabular"
            />
          </div>
        </div>
        <div>
          <label htmlFor="sig-loc" className="block font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1">
            المقر والجامعة
          </label>
          <input
            id="sig-loc"
            type="text"
            value={sigLocation}
            onChange={(e) => setSigLocation(e.target.value)}
            className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] dark:text-[#F1F5F9] px-3 py-1.5"
          />
        </div>

        <div className="flex gap-2 pt-2">
          <button
            type="button"
            onClick={() => void handleCopySignature('html')}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F172A] dark:bg-[#0284C7] text-white text-xs font-semibold hover:bg-[#1E293B] dark:hover:bg-[#0369A1]"
          >
            {copiedSig === 'html' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedSig === 'html' ? 'تم النسخ' : 'نسخ كود HTML'}</span>
          </button>
          <button
            type="button"
            onClick={() => void handleCopySignature('plain')}
            className="px-4 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F8FAFC] dark:hover:bg-[#13253E]"
          >
            {copiedSig === 'plain' ? 'تم النسخ' : 'نسخ نصي'}
          </button>
        </div>
      </div>

      <div className="lg:col-span-7 bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-6 space-y-4">
        <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
          معاينة التوقيع الرسمي (HTML / Plain)
        </h3>
        <div className="p-6 rounded-xl bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959]">
          <div className="itsu-keep-light bg-white border border-[#E2E8F0] rounded-xl p-5 flex flex-col sm:flex-row items-center gap-6">
            <div className="sm:border-l sm:border-[#0284C7] sm:pl-6 flex flex-col items-center text-center shrink-0">
              <ItsuLogo variant="vertical" appearance="color" />
            </div>
            <div className="space-y-1 text-center sm:text-right">
              <div className="font-display text-base font-extrabold text-[#0F172A]">
                {sigName}
              </div>
              <div className="text-xs font-semibold text-[#0369A1]">{sigRole}</div>
              <div className="font-mono-tabular text-xs text-[#475569] pt-2" dir="ltr">
                {sigEmail} · {sigDomain}
              </div>
              <div className="text-xs text-[#64748B]">{sigLocation}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
