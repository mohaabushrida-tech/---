import { ImagePlus, Upload } from 'lucide-react';
import type { ChangeEvent, RefObject } from 'react';
import type {
  HomeCtaTarget,
  HomeHeroLayout,
  HomeHeroSurfaceStyle,
  MediaPhoto,
} from '../../types/itsu';
import { HOME_CTA_TARGETS } from '../../utils/homeConfig';

interface HeroBannerTabProps {
  heroLayout: HomeHeroLayout;
  heroSurfaceStyle: HomeHeroSurfaceStyle;
  showHeroStatsBar: boolean;
  heroBadge: string;
  heroTitle: string;
  heroSubtitle: string;
  heroPrimaryCtaLabel: string;
  heroPrimaryCtaTarget: HomeCtaTarget;
  heroSecondaryCtaLabel: string;
  heroSecondaryCtaTarget: HomeCtaTarget | 'auth';
  heroImageUrl: string;
  heroImageCaption: string;
  spotlightEnabled: boolean;
  spotlightText: string;
  spotlightLinkLabel: string;
  spotlightTarget: HomeCtaTarget;
  mediaPhotos: MediaPhoto[];
  uploadingImage: boolean;
  fileInputRef: RefObject<HTMLInputElement | null>;
  onChangeHeroLayout: (layout: HomeHeroLayout) => void;
  onChangeHeroSurfaceStyle: (style: HomeHeroSurfaceStyle) => void;
  onChangeShowHeroStatsBar: (show: boolean) => void;
  onChangeHeroBadge: (val: string) => void;
  onChangeHeroTitle: (val: string) => void;
  onChangeHeroSubtitle: (val: string) => void;
  onChangePrimaryCtaLabel: (val: string) => void;
  onChangePrimaryCtaTarget: (target: HomeCtaTarget) => void;
  onChangeSecondaryCtaLabel: (val: string) => void;
  onChangeSecondaryCtaTarget: (target: HomeCtaTarget | 'auth') => void;
  onChangeHeroImageUrl: (url: string) => void;
  onChangeHeroImageCaption: (caption: string) => void;
  onImageUpload: (e: ChangeEvent<HTMLInputElement>) => Promise<void>;
  onChangeSpotlightEnabled: (enabled: boolean) => void;
  onChangeSpotlightText: (val: string) => void;
  onChangeSpotlightLinkLabel: (val: string) => void;
  onChangeSpotlightTarget: (target: HomeCtaTarget) => void;
}

export function HeroBannerTab({
  heroLayout,
  heroSurfaceStyle,
  showHeroStatsBar,
  heroBadge,
  heroTitle,
  heroSubtitle,
  heroPrimaryCtaLabel,
  heroPrimaryCtaTarget,
  heroSecondaryCtaLabel,
  heroSecondaryCtaTarget,
  heroImageUrl,
  heroImageCaption,
  spotlightEnabled,
  spotlightText,
  spotlightLinkLabel,
  spotlightTarget,
  mediaPhotos,
  uploadingImage,
  fileInputRef,
  onChangeHeroLayout,
  onChangeHeroSurfaceStyle,
  onChangeShowHeroStatsBar,
  onChangeHeroBadge,
  onChangeHeroTitle,
  onChangeHeroSubtitle,
  onChangePrimaryCtaLabel,
  onChangePrimaryCtaTarget,
  onChangeSecondaryCtaLabel,
  onChangeSecondaryCtaTarget,
  onChangeHeroImageUrl,
  onChangeHeroImageCaption,
  onImageUpload,
  onChangeSpotlightEnabled,
  onChangeSpotlightText,
  onChangeSpotlightLinkLabel,
  onChangeSpotlightTarget,
}: HeroBannerTabProps) {
  return (
    <>
      <section className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 space-y-4">
        <h3 className="font-display text-sm sm:text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] border-b border-[#E2E8F0] dark:border-[#203959] pb-2.5">
          تخطيط واجهة الترحيب وهيكلة البطاقة
        </h3>

        <div className="space-y-2">
          <div className="text-xs font-semibold text-[#334155] dark:text-[#CBD5E1]">شكل التخطيط الهندسي:</div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {(
              [
                { id: 'split', title: 'متوازن مع صورة جانبية', desc: 'نصوص يميناً وصورة يساراً' },
                { id: 'banner', title: 'غلاف بانورامي عريض', desc: 'تغطية شاملة بهوية الاتحاد والصورة' },
                { id: 'compact', title: 'ترحيب مدمج وسريع', desc: 'بدون صورة لتسريع وصول الخدمات' },
              ] as const
            ).map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => onChangeHeroLayout(l.id)}
                className={`p-3 rounded-xl border text-right transition-colors ${
                  heroLayout === l.id
                    ? 'border-[#0284C7] bg-[#F0F9FF] dark:bg-[#0C2A44] ring-1 ring-[#0284C7]'
                    : 'border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#13263E] hover:bg-white dark:hover:bg-[#18304E]'
                }`}
              >
                <div className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">{l.title}</div>
                <div className="text-[11px] text-[#475569] dark:text-[#94A3B8] mt-0.5">{l.desc}</div>
              </button>
            ))}
          </div>
        </div>

        {heroLayout !== 'banner' && (
          <div className="space-y-2 pt-2 border-t border-[#F1F5F9] dark:border-[#203959]">
            <div className="text-xs font-semibold text-[#334155] dark:text-[#CBD5E1]">نمط سطح الترحيب (ضمن الألوان الموحدة):</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {(
                [
                  { id: 'primary_band', title: 'الشريط الرسمي الداكن (موصى به)' },
                  { id: 'surface', title: 'سطح البطاقة القياسي' },
                  { id: 'tinted', title: 'تدرج جوي هادئ' },
                ] as const
              ).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onChangeHeroSurfaceStyle(s.id)}
                  className={`p-2.5 rounded-xl border text-center text-xs font-bold transition-colors ${
                    heroSurfaceStyle === s.id
                      ? 'border-[#0284C7] bg-[#F0F9FF] dark:bg-[#0C2A44] text-[#0369A1] dark:text-[#7DD3FC]'
                      : 'border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#13263E] text-[#334155] dark:text-[#CBD5E1]'
                  }`}
                >
                  {s.title}
                </button>
              ))}
            </div>
          </div>
        )}

        <label className="flex items-center gap-2.5 pt-2 text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] cursor-pointer">
          <input
            type="checkbox"
            checked={showHeroStatsBar}
            onChange={(e) => onChangeShowHeroStatsBar(e.target.checked)}
            className="rounded border-[#94A3B8]"
          />
          <span>عرض الشريط السفلي (الهوية المعتمدة · عدد اللجان · رابط الشكاوى السرية)</span>
        </label>
      </section>

      <section className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 space-y-3.5">
        <div className="flex items-center justify-between gap-2 border-b border-[#E2E8F0] dark:border-[#203959] pb-2.5">
          <div>
            <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              شريط التنويه / الإعلان المثبت أعلى الصفحة
            </h3>
            <p className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
              مثالي لإعلان مواعيد التسجيل، المسابقات، أو التعاميم الهامة.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer text-[#0F172A] dark:text-[#F1F5F9]">
            <input
              type="checkbox"
              checked={spotlightEnabled}
              onChange={(e) => onChangeSpotlightEnabled(e.target.checked)}
              className="rounded border-[#94A3B8]"
            />
            <span>{spotlightEnabled ? 'مفعّل' : 'مخفي'}</span>
          </label>
        </div>

        {spotlightEnabled && (
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-6">
              <label htmlFor="hc-spot-text" className="block text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1] mb-1">
                نص الإعلان المختصر
              </label>
              <input
                id="hc-spot-text"
                type="text"
                maxLength={180}
                value={spotlightText}
                onChange={(e) => onChangeSpotlightText(e.target.value)}
                placeholder="مثال: فتح باب التسجيل في معسكر الأمن السيبراني حتى الخميس"
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#203959] px-3 py-2 text-xs bg-white dark:bg-[#13263E] dark:text-[#F1F5F9]"
              />
            </div>
            <div className="sm:col-span-3">
              <label htmlFor="hc-spot-btn" className="block text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1] mb-1">
                نص الزر
              </label>
              <input
                id="hc-spot-btn"
                type="text"
                maxLength={48}
                value={spotlightLinkLabel}
                onChange={(e) => onChangeSpotlightLinkLabel(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#203959] px-3 py-2 text-xs bg-white dark:bg-[#13263E] dark:text-[#F1F5F9]"
              />
            </div>
            <div className="sm:col-span-3">
              <label htmlFor="hc-spot-target" className="block text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1] mb-1">
                وجهة الانتقال
              </label>
              <select
                id="hc-spot-target"
                value={spotlightTarget}
                onChange={(e) => onChangeSpotlightTarget(e.target.value as HomeCtaTarget)}
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#203959] px-2.5 py-2 text-xs bg-white dark:bg-[#13263E] dark:text-[#F1F5F9]"
              >
                {HOME_CTA_TARGETS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </section>

      <section className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 space-y-4">
        <h3 className="font-display text-sm sm:text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] border-b border-[#E2E8F0] dark:border-[#203959] pb-2.5">
          نصوص الترحيب والأزرار والصورة الرئيسية
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="hc-badge" className="block text-xs font-semibold text-[#334155] dark:text-[#CBD5E1] mb-1">
              السطر التعريفي أعلى العنوان
            </label>
            <input
              id="hc-badge"
              type="text"
              maxLength={100}
              value={heroBadge}
              onChange={(e) => onChangeHeroBadge(e.target.value)}
              className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#203959] px-3 py-2 text-xs bg-white dark:bg-[#13263E] dark:text-[#F1F5F9]"
            />
          </div>
          <div>
            <label htmlFor="hc-title" className="block text-xs font-semibold text-[#334155] dark:text-[#CBD5E1] mb-1">
              العنوان الرئيسي الكبير
            </label>
            <input
              id="hc-title"
              type="text"
              maxLength={140}
              value={heroTitle}
              onChange={(e) => onChangeHeroTitle(e.target.value)}
              className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#203959] px-3 py-2 text-xs font-bold bg-white dark:bg-[#13263E] dark:text-[#F1F5F9]"
            />
          </div>
        </div>

        <div>
          <label htmlFor="hc-subtitle" className="block text-xs font-semibold text-[#334155] dark:text-[#CBD5E1] mb-1">
            النبذة المختصرة تحت العنوان
          </label>
          <textarea
            id="hc-subtitle"
            rows={2}
            maxLength={280}
            value={heroSubtitle}
            onChange={(e) => onChangeHeroSubtitle(e.target.value)}
            className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#203959] px-3 py-2 text-xs bg-white dark:bg-[#13263E] dark:text-[#F1F5F9] resize-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2 border-t border-[#F1F5F9] dark:border-[#203959]">
          <div className="space-y-2">
            <label htmlFor="hc-cta" className="block text-xs font-semibold text-[#334155] dark:text-[#CBD5E1]">
              الزر الرئيسي
            </label>
            <input
              id="hc-cta"
              type="text"
              maxLength={48}
              value={heroPrimaryCtaLabel}
              onChange={(e) => onChangePrimaryCtaLabel(e.target.value)}
              className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#203959] px-3 py-2 text-xs bg-white dark:bg-[#13263E] dark:text-[#F1F5F9]"
            />
            <select
              aria-label="وجهة الزر الرئيسي"
              value={heroPrimaryCtaTarget}
              onChange={(e) => onChangePrimaryCtaTarget(e.target.value as HomeCtaTarget)}
              className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#203959] px-2.5 py-1.5 text-xs bg-[#F8FAFC] dark:bg-[#13263E] dark:text-[#F1F5F9]"
            >
              {HOME_CTA_TARGETS.map((t) => (
                <option key={t.id} value={t.id}>
                  الوجهة: {t.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label htmlFor="hc-cta-sec" className="block text-xs font-semibold text-[#334155] dark:text-[#CBD5E1]">
              الزر الثانوي
            </label>
            <input
              id="hc-cta-sec"
              type="text"
              maxLength={48}
              value={heroSecondaryCtaLabel}
              onChange={(e) => onChangeSecondaryCtaLabel(e.target.value)}
              className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#203959] px-3 py-2 text-xs bg-white dark:bg-[#13263E] dark:text-[#F1F5F9]"
            />
            <select
              aria-label="وجهة الزر الثانوي"
              value={heroSecondaryCtaTarget}
              onChange={(e) => onChangeSecondaryCtaTarget(e.target.value as HomeCtaTarget | 'auth')}
              className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#203959] px-2.5 py-1.5 text-xs bg-[#F8FAFC] dark:bg-[#13263E] dark:text-[#F1F5F9]"
            >
              <option value="auth">الوجهة: نافذة تسجيل الدخول / رقم القيد</option>
              {HOME_CTA_TARGETS.map((t) => (
                <option key={t.id} value={t.id}>
                  الوجهة: {t.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="pt-3 border-t border-[#F1F5F9] dark:border-[#203959] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#334155] dark:text-[#CBD5E1] inline-flex items-center gap-1.5">
              <ImagePlus className="w-4 h-4 itsu-accent-text" aria-hidden="true" />
              <span>صورة الواجهة الرئيسية</span>
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => void onImageUpload(e)}
                className="hidden"
              />
              <button
                type="button"
                disabled={uploadingImage}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg itsu-accent-soft border text-xs font-semibold disabled:opacity-50"
              >
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{uploadingImage ? 'جارٍ الضغط...' : 'رفع صورة جديدة'}</span>
              </button>
              {heroImageUrl && (
                <button
                  type="button"
                  onClick={() => onChangeHeroImageUrl('')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#203959] bg-white dark:bg-[#13263E] text-xs text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-white"
                >
                  صورة الكلية الافتراضية
                </button>
              )}
            </div>
          </div>

          {mediaPhotos.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8]">
                أو اختر صورة مباشرة من معرض الإعلام ({mediaPhotos.length}):
              </div>
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {mediaPhotos.slice(0, 8).map((photo) => {
                  const isPicked = heroImageUrl === photo.imageDataUrl;
                  return (
                    <button
                      key={photo.id}
                      type="button"
                      onClick={() => {
                        onChangeHeroImageUrl(photo.imageDataUrl);
                        if (photo.title) onChangeHeroImageCaption(photo.title);
                      }}
                      title={photo.title}
                      className={`relative w-16 h-12 rounded-lg overflow-hidden border shrink-0 transition-all ${
                        isPicked
                          ? 'border-[#0284C7] ring-2 ring-[#0284C7]'
                          : 'border-[#CBD5E1] dark:border-[#203959] opacity-85 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={photo.imageDataUrl}
                        alt={photo.title}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="hc-img-url" className="block text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1] mb-1">
                رابط صورة مباشر (https)
              </label>
              <input
                id="hc-img-url"
                type="text"
                dir="ltr"
                value={
                  heroImageUrl.startsWith('data:image/')
                    ? '[صورة مرفوعة ومضغوطة جاهزة]'
                    : heroImageUrl
                }
                readOnly={heroImageUrl.startsWith('data:image/')}
                onChange={(e) => onChangeHeroImageUrl(e.target.value)}
                placeholder="اتركه فارغاً للصورة الافتراضية"
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#203959] px-3 py-2 text-xs bg-white dark:bg-[#13263E] dark:text-[#F1F5F9] font-mono-tabular"
              />
            </div>
            <div>
              <label htmlFor="hc-img-caption" className="block text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1] mb-1">
                التعليق الظاهر على الصورة
              </label>
              <input
                id="hc-img-caption"
                type="text"
                maxLength={120}
                value={heroImageCaption}
                onChange={(e) => onChangeHeroImageCaption(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#203959] px-3 py-2 text-xs bg-white dark:bg-[#13263E] dark:text-[#F1F5F9]"
              />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
