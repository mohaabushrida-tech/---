/**
 * مساحة فريق الاتحاد · استوديو الإعلام والهوية البصرية
 * أبرز الصادرات: DigitalAndSignageStudio
 */
import {
  Mail,
  Palette,
  Printer,
} from 'lucide-react';
import { Suspense, useId, useState } from 'react';
import { lazyWithRetry } from '../../utils/core/lazyWithRetry';
import {
  downloadSvgElementAsPng,
  downloadSvgElementAsSvg,
  triggerIsolatedPrint,
  type PrintFormatId,
} from '../../utils/media/printSystem';
import { useConfirm } from '../../core/ui/ConfirmDialog';
import { SectionLoadingSkeleton } from '../../core/ui/SectionLoadingSkeleton';
import type { BrandIdentityConfig } from '../../types/itsu';
import { BrandReferenceTab } from './BrandReferenceTab';

const CardsAndEnvelopeTab = lazyWithRetry(() =>
  import('./CardsAndEnvelopeTab').then((m) => ({ default: m.CardsAndEnvelopeTab }))
);
const EmailSignatureTab = lazyWithRetry(() =>
  import('./EmailSignatureTab').then((m) => ({ default: m.EmailSignatureTab }))
);

interface DigitalAndSignageStudioProps {
  presidentName?: string;
  brandIdentity?: BrandIdentityConfig;
  activeTermLabel?: string;
  isPresident?: boolean;
  onFeedback?: (msg: string) => void;
}

type StudioSubView = 'brand_ref' | 'cards_envelope' | 'email_sig';

export function DigitalAndSignageStudio({
  presidentName = 'رئيس اتحاد الطلبة',
  brandIdentity,
  activeTermLabel,
  isPresident = false,
  onFeedback,
}: DigitalAndSignageStudioProps) {
  const uid = useId().replace(/:/g, '');
  const confirm = useConfirm();
  const [subView, setSubView] = useState<StudioSubView>('brand_ref');

  const notify = (msg: string) => {
    if (onFeedback) onFeedback(msg);
  };

  const handlePrintElement = async (
    el: HTMLElement | null,
    format: PrintFormatId,
    title: string,
    message: string
  ) => {
    const confirmed = await confirm({
      title,
      message,
      confirmLabel: 'فتح نافذة الطباعة / PDF',
    });
    if (!confirmed) return;
    triggerIsolatedPrint(el, format);
  };

  const handleDownloadBrandSvg = (id: string, filename: string) => {
    const el = document.getElementById(id) as SVGSVGElement | null;
    if (downloadSvgElementAsSvg(el, filename)) {
      notify(`تم تنزيل ملف (${filename}.svg) جاهزاً للطباعة والتطريز.`);
    }
  };

  const handleDownloadBrandPng = async (id: string, filename: string, size = 1024) => {
    const el = document.getElementById(id) as SVGSVGElement | null;
    if (await downloadSvgElementAsPng(el, filename, size, size)) {
      notify(`تم تصدير (${filename}.png) بدقة عالية.`);
    }
  };

  const tabs: { id: StudioSubView; label: string; icon: typeof Palette }[] = [
    {
      id: 'brand_ref',
      label: isPresident ? 'الشعار المرجعي والختم (PDF/SVG)' : 'دليل الشعارات والهوية (PDF/SVG)',
      icon: Palette,
    },
    { id: 'cards_envelope', label: 'بطاقة التعريف والظرف (CR80 / DL)', icon: Printer },
    { id: 'email_sig', label: 'توقيع البريد الموحد', icon: Mail },
  ];

  return (
    <div className="space-y-6">
      {/* Sub-navigation */}
      <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 space-y-4">
        <div className="space-y-1">
          <div className="text-xs font-semibold text-[#0369A1] dark:text-[#38BDF8]">
            استوديو الهوية والمقاسات المعتمدة · {brandIdentity?.universityLabel || 'جامعة سبها'}
          </div>
          <h2 className="font-display text-xl font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
            {isPresident
              ? 'الشعار والختم، البطاقات (CR80)، الأظرف (DL)، المنشورات، واللافتات الميدانية'
              : 'دليل الشعارات، البطاقات (CR80)، الأظرف (DL)، وتوقيع البريد الموحد'}
          </h2>
          <p className="text-xs text-[#475569] dark:text-[#CBD5E1] max-w-3xl">
            {isPresident
              ? 'كل قالب يعمل بمقاسه الحقيقي المعزول أو بحفظ PDF/PNG نظيف: الشعارات والختم بثلاثة قياسات معايرة، البطاقات بمقاس 85.6×54 مم بدون قص أو تمدد، واللافتات بتصدير PNG/SVG مباشر خالٍ من أخطاء المتصفح.'
              : 'كل قالب يعمل بمقاسه الحقيقي المعزول أو بحفظ PDF/PNG نظيف: الشعارات الرسمية المعتمدة وبطاقات التعريف بمقاس 85.6×54 مم بوجهين جاهزة للطباعة الفورية.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E2E8F0] dark:border-[#203959]">
          {tabs.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubView(t.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border text-[13px] font-semibold transition-colors ${
                  subView === t.id
                    ? 'bg-[#F0F9FF] dark:bg-[#0284C7]/20 text-[#0369A1] dark:text-[#38BDF8] border-[#0284C7]'
                    : 'bg-white dark:bg-[#102238] text-[#475569] dark:text-[#CBD5E1] border-[#E2E8F0] dark:border-[#203959] hover:text-[#0F172A] dark:hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 1. Reference Brand Marks & President-Only Official Seal Print/PDF System */}
      {subView === 'brand_ref' && (
        <BrandReferenceTab
          uid={uid}
          canManageOfficialSeal={isPresident}
          onPrintElement={handlePrintElement}
          onDownloadSvg={handleDownloadBrandSvg}
          onDownloadPng={handleDownloadBrandPng}
        />
      )}

      <Suspense
        fallback={
          <SectionLoadingSkeleton
            variant="panel"
            label="جارٍ تحميل أدوات الهوية..."
          />
        }
      >
        {/* 2. ID Card (CR80 85.6x54mm) + DL Envelope (220x110mm) */}
        {subView === 'cards_envelope' && (
          <CardsAndEnvelopeTab
            brandIdentity={brandIdentity}
            activeTermLabel={activeTermLabel}
            onFeedback={notify}
          />
        )}

        {/* 3. Unified Email Signature */}
        {subView === 'email_sig' && (
          <EmailSignatureTab presidentName={presidentName} onNotify={notify} />
        )}
      </Suspense>
    </div>
  );
}
