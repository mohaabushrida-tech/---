/**
 * مساحة فريق الاتحاد · إدارة الاتحاد وتخصيص البوابة
 * أبرز الصادرات: HeroBannerTab
 */
import {
  ArrowDown,
  ArrowUp,
  Check,
  ImagePlus,
  Images,
  Link2,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { useState, type ChangeEvent, type RefObject } from 'react';
import type {
  HomeCtaTarget,
  HomeHeroLayout,
  HomeHeroMediaMode,
  HomeHeroSlide,
  HomeHeroSurfaceStyle,
  MediaPhoto,
} from '../../types/itsu';
import {
  HERO_SLIDE_INTERVAL_OPTIONS,
  HOME_CTA_TARGETS,
  MAX_HERO_SLIDES,
  isAllowedHeroImageUrl,
} from '../../utils/portal/homeConfig';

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
  heroMediaMode: HomeHeroMediaMode;
  heroImageUrl: string;
  heroImageCaption: string;
  heroSlides: HomeHeroSlide[];
  heroSlideIntervalSec: number;
  spotlightEnabled: boolean;
  spotlightText: string;
  spotlightLinkLabel: string;
  spotlightTarget: HomeCtaTarget;
  mediaPhotos: MediaPhoto[];
  uploadingImage: boolean;
  fileInputRef: RefObject<HTMLInputElement | null>;
  slidesFileInputRef: RefObject<HTMLInputElement | null>;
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
  onChangeHeroMediaMode: (mode: HomeHeroMediaMode) => void;
  onChangeHeroImageUrl: (url: string) => void;
  onChangeHeroImageCaption: (caption: string) => void;
  onChangeHeroSlideIntervalSec: (seconds: number) => void;
  onAddHeroSlideUrl: (imageUrl: string, caption?: string) => boolean;
  onToggleMediaPhotoSlide: (photo: MediaPhoto) => void;
  onUpdateHeroSlideCaption: (id: string, caption: string) => void;
  onMoveHeroSlide: (id: string, dir: 'up' | 'down') => void;
  onRemoveHeroSlide: (id: string) => void;
  onClearHeroSlides: () => void;
  onImageUpload: (e: ChangeEvent<HTMLInputElement>) => Promise<void>;
  onSlidesUpload: (e: ChangeEvent<HTMLInputElement>) => Promise<void>;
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
  heroMediaMode,
  heroImageUrl,
  heroImageCaption,
  heroSlides,
  heroSlideIntervalSec,
  spotlightEnabled,
  spotlightText,
  spotlightLinkLabel,
  spotlightTarget,
  mediaPhotos,
  uploadingImage,
  fileInputRef,
  slidesFileInputRef,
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
  onChangeHeroMediaMode,
  onChangeHeroImageUrl,
  onChangeHeroImageCaption,
  onChangeHeroSlideIntervalSec,
  onAddHeroSlideUrl,
  onToggleMediaPhotoSlide,
  onUpdateHeroSlideCaption,
  onMoveHeroSlide,
  onRemoveHeroSlide,
  onClearHeroSlides,
  onImageUpload,
  onSlidesUpload,
  onChangeSpotlightEnabled,
  onChangeSpotlightText,
  onChangeSpotlightLinkLabel,
  onChangeSpotlightTarget,
}: HeroBannerTabProps) {
  const [newSlideUrl, setNewSlideUrl] = useState('');
  const [newSlideCaption, setNewSlideCaption] = useState('');
  const [slideUrlError, setSlideUrlError] = useState<string | null>(null);

  const handleAddSlideFromUrl = () => {
    const trimmed = newSlideUrl.trim();
    if (!trimmed) {
      setSlideUrlError('أدخل رابط الصورة أولاً (يبدأ بـ https://).');
      return;
    }
    if (!isAllowedHeroImageUrl(trimmed)) {
      setSlideUrlError('الرابط غير صالح؛ يرجى إدخال رابط يبدأ بـ https://');
      return;
    }
    if (heroSlides.length >= MAX_HERO_SLIDES) {
      setSlideUrlError(`وصلت إلى الحد الأقصى (${MAX_HERO_SLIDES} صور). احذف شريحة لإضافة جديدة.`);
      return;
    }
    const ok = onAddHeroSlideUrl(trimmed, newSlideCaption.trim());
    if (ok) {
      setNewSlideUrl('');
      setNewSlideCaption('');
      setSlideUrlError(null);
    }
  };
  return (
    <>
      <section className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 space-y-4">
        <h3 className="font-display text-sm sm:text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] border-b border-[#E2E8F0] dark:border-[#203959] pb-2.5">
          تخطيط واجهة الترحيب وهيكلة البطاقة
        </h3>

        <div className="space-y-2">
          <div className="text-xs font-semibold text-[#334155] dark:text-[#CBD5E1]">شكل التخطيط الهندسي:</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {(
              [
                { id: 'split', title: 'متوازن مع صورة جانبية', desc: 'نصوص يميناً وصورة كاملة يساراً' },
                { id: 'banner', title: 'غلاف بانورامي بصورة كاملة', desc: 'صورة واضحة بأبعادها الكاملة أعلى النصوص' },
                { id: 'banner_backdrop', title: 'غلاف بانورامي خلف النص (كالسابق)', desc: 'صورة عريضة ممزوجة كخلفية خلف النصوص والأزرار' },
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

        {heroLayout !== 'banner_backdrop' && (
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

        <div className="pt-3 border-t border-[#F1F5F9] dark:border-[#203959] space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div>
              <span className="text-xs font-semibold text-[#334155] dark:text-[#CBD5E1] inline-flex items-center gap-1.5">
                {heroMediaMode === 'slideshow' ? (
                  <Images className="w-4 h-4 itsu-accent-text" aria-hidden="true" />
                ) : (
                  <ImagePlus className="w-4 h-4 itsu-accent-text" aria-hidden="true" />
                )}
                <span>صورة الواجهة الرئيسية وعرض الشرائح</span>
              </span>
              <p className="text-[11px] text-[#475569] dark:text-[#94A3B8] mt-0.5">
                اختر بين عرض صورة واحدة ثابتة أو تشغيل شريط صور متعددة تلقائياً في الواجهة.
              </p>
            </div>

            <div
              className="inline-flex items-center gap-1 bg-[#F8FAFC] dark:bg-[#13263E] border border-[#E2E8F0] dark:border-[#203959] rounded-lg p-1"
              role="group"
              aria-label="نمط عرض صور الواجهة"
            >
              <button
                type="button"
                aria-pressed={heroMediaMode === 'single'}
                onClick={() => onChangeHeroMediaMode('single')}
                className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors whitespace-nowrap ${
                  heroMediaMode === 'single'
                    ? 'itsu-btn-primary'
                    : 'text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-white'
                }`}
              >
                صورة واحدة ثابتة
              </button>
              <button
                type="button"
                aria-pressed={heroMediaMode === 'slideshow'}
                onClick={() => onChangeHeroMediaMode('slideshow')}
                className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors whitespace-nowrap ${
                  heroMediaMode === 'slideshow'
                    ? 'itsu-btn-primary'
                    : 'text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-white'
                }`}
              >
                صور متعددة وعرض شرائح
              </button>
            </div>
          </div>

          {heroLayout === 'compact' && (
            <div className="p-2.5 rounded-lg bg-[#FFFBEB] dark:bg-[#2E2208] border border-[#FDE68A] dark:border-[#78530E] text-[11px] font-medium text-[#92400E] dark:text-[#FDE68A]">
              ملاحظة: التخطيط المختار حالياً هو «ترحيب مدمج» بدون صور؛ بدّل إلى «متوازن مع صورة جانبية» أو «غلاف بانورامي عريض» أعلاه لإظهار الصور أو عرض الشرائح.
            </div>
          )}

          {heroMediaMode === 'single' ? (
            <div className="space-y-3">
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
                          aria-label={`اختيار صورة ${photo.title}`}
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
          ) : (
            <div className="space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2.5 bg-[#F8FAFC] dark:bg-[#13263E] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={slidesFileInputRef}
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => void onSlidesUpload(e)}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={uploadingImage || heroSlides.length >= MAX_HERO_SLIDES}
                    onClick={() => slidesFileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg itsu-accent-soft border text-xs font-semibold disabled:opacity-50"
                  >
                    <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{uploadingImage ? 'جارٍ ضغط الصور...' : 'رفع صور للشرائح'}</span>
                  </button>
                  <span className="text-[11px] font-semibold font-mono-tabular text-[#475569] dark:text-[#CBD5E1]">
                    {heroSlides.length} / {MAX_HERO_SLIDES} شرائح
                  </span>
                  {heroSlides.length > 0 && (
                    <button
                      type="button"
                      onClick={onClearHeroSlides}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#203959] bg-white dark:bg-[#0E1C2F] text-[11px] text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#3A1418]"
                    >
                      <Trash2 className="w-3 h-3" aria-hidden="true" />
                      <span>مسح الكل</span>
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <label htmlFor="hc-slide-interval" className="text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1] whitespace-nowrap">
                    سرعة العرض:
                  </label>
                  <select
                    id="hc-slide-interval"
                    value={heroSlideIntervalSec}
                    onChange={(e) => onChangeHeroSlideIntervalSec(Number(e.target.value))}
                    className="rounded-lg border border-[#CBD5E1] dark:border-[#203959] px-2.5 py-1.5 text-xs bg-white dark:bg-[#0E1C2F] dark:text-[#F1F5F9]"
                  >
                    {HERO_SLIDE_INTERVAL_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {mediaPhotos.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8]">
                    أضف أو أزل من معرض الإعلام (حد أقصى {MAX_HERO_SLIDES} صور):
                  </div>
                  <div className="flex items-center gap-2 overflow-x-auto pb-1">
                    {mediaPhotos.slice(0, 10).map((photo) => {
                      const isAdded = heroSlides.some((s) => s.imageUrl === photo.imageDataUrl);
                      return (
                        <button
                          key={photo.id}
                          type="button"
                          onClick={() => onToggleMediaPhotoSlide(photo)}
                          disabled={!isAdded && heroSlides.length >= MAX_HERO_SLIDES}
                          title={isAdded ? `إزالة ${photo.title} من الشرائح` : `إضافة ${photo.title} إلى الشرائح`}
                          aria-label={isAdded ? `إزالة ${photo.title} من الشرائح` : `إضافة ${photo.title} إلى الشرائح`}
                          aria-pressed={isAdded}
                          className={`relative w-16 h-12 rounded-lg overflow-hidden border shrink-0 transition-all disabled:opacity-40 ${
                            isAdded
                              ? 'border-[#0284C7] ring-2 ring-[#0284C7]'
                              : 'border-[#CBD5E1] dark:border-[#203959] opacity-85 hover:opacity-100'
                          }`}
                        >
                          <img
                            src={photo.imageDataUrl}
                            alt={photo.title}
                            className="w-full h-full object-cover"
                          />
                          {isAdded && (
                            <span className="absolute top-1 left-1 w-4 h-4 rounded-full bg-[#0284C7] text-white flex items-center justify-center">
                              <Check className="w-2.5 h-2.5" aria-hidden="true" />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
                <div className="sm:col-span-5">
                  <label htmlFor="hc-new-slide-url" className="block text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1] mb-1">
                    إضافة شريحة عبر رابط (https)
                  </label>
                  <div className="relative">
                    <Link2 className="w-3.5 h-3.5 text-[#64748B] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                    <input
                      id="hc-new-slide-url"
                      type="text"
                      dir="ltr"
                      value={newSlideUrl}
                      onChange={(e) => {
                        setNewSlideUrl(e.target.value);
                        if (slideUrlError) setSlideUrlError(null);
                      }}
                      placeholder="https://..."
                      className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#203959] pr-8 pl-2.5 py-2 text-xs bg-white dark:bg-[#13263E] dark:text-[#F1F5F9] font-mono-tabular"
                    />
                  </div>
                </div>
                <div className="sm:col-span-5">
                  <label htmlFor="hc-new-slide-cap" className="block text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1] mb-1">
                    وصف الشريحة (اختياري)
                  </label>
                  <input
                    id="hc-new-slide-cap"
                    type="text"
                    maxLength={120}
                    value={newSlideCaption}
                    onChange={(e) => setNewSlideCaption(e.target.value)}
                    placeholder="مثال: ورشة البرمجة التطبيقية"
                    className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#203959] px-3 py-2 text-xs bg-white dark:bg-[#13263E] dark:text-[#F1F5F9]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <button
                    type="button"
                    disabled={heroSlides.length >= MAX_HERO_SLIDES}
                    onClick={handleAddSlideFromUrl}
                    className="w-full min-h-[34px] inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg itsu-btn-primary text-xs font-bold disabled:opacity-50 whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>إضافة</span>
                  </button>
                </div>
              </div>

              {slideUrlError && (
                <p role="alert" className="text-[11px] font-semibold text-[#B91C1C] dark:text-[#FCA5A5]">
                  {slideUrlError}
                </p>
              )}

              {heroSlides.length === 0 ? (
                <div className="p-4 rounded-xl border border-dashed border-[#CBD5E1] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#13263E] text-center text-xs text-[#475569] dark:text-[#94A3B8]">
                  لم تتم إضافة صور بعد في قائمة الشرائح — ارفع صوراً من جهازك أو اختر من معرض الإعلام أو أضف رابطاً مباشراً (وإلا ستظهر صورة الكلية الافتراضية).
                </div>
              ) : (
                <div className="space-y-2">
                  {heroSlides.map((slide, idx) => (
                    <div
                      key={slide.id}
                      className="flex flex-col sm:flex-row sm:items-center gap-2.5 p-2.5 rounded-xl border border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#13263E]"
                    >
                      <div className="flex items-center gap-2.5 shrink-0">
                        <span className="w-6 h-6 rounded-md bg-[#0F172A] dark:bg-[#1D3B60] text-white text-[11px] font-bold font-mono-tabular flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <img
                          src={slide.imageUrl}
                          alt={slide.caption || `شريحة ${idx + 1}`}
                          referrerPolicy="no-referrer"
                          className="w-16 h-11 rounded-lg object-cover border border-[#CBD5E1] dark:border-[#203959] bg-[#0F172A]"
                        />
                      </div>

                      <div className="flex-1 min-w-0">
                        <input
                          type="text"
                          maxLength={120}
                          aria-label={`تعليق الشريحة ${idx + 1}`}
                          value={slide.caption ?? ''}
                          onChange={(e) => onUpdateHeroSlideCaption(slide.id, e.target.value)}
                          placeholder={heroImageCaption || 'أدخل تعليق الشريحة أو اتركه يستخدم التعليق الافتراضي'}
                          className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#203959] px-2.5 py-1.5 text-xs bg-white dark:bg-[#0E1C2F] dark:text-[#F1F5F9]"
                        />
                      </div>

                      <div className="flex items-center gap-1 shrink-0 self-end sm:self-center">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => onMoveHeroSlide(slide.id, 'up')}
                          aria-label={`تحريك الشريحة ${idx + 1} للأعلى`}
                          className="w-8 h-8 rounded-lg border border-[#CBD5E1] dark:border-[#203959] bg-white dark:bg-[#0E1C2F] text-[#334155] dark:text-[#CBD5E1] flex items-center justify-center hover:bg-[#F1F5F9] dark:hover:bg-[#18304E] disabled:opacity-35"
                        >
                          <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === heroSlides.length - 1}
                          onClick={() => onMoveHeroSlide(slide.id, 'down')}
                          aria-label={`تحريك الشريحة ${idx + 1} للأسفل`}
                          className="w-8 h-8 rounded-lg border border-[#CBD5E1] dark:border-[#203959] bg-white dark:bg-[#0E1C2F] text-[#334155] dark:text-[#CBD5E1] flex items-center justify-center hover:bg-[#F1F5F9] dark:hover:bg-[#18304E] disabled:opacity-35"
                        >
                          <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveHeroSlide(slide.id)}
                          aria-label={`حذف الشريحة ${idx + 1}`}
                          className="w-8 h-8 rounded-lg border border-[#FECACA] dark:border-[#7F1D1D] bg-[#FEF2F2] dark:bg-[#3A1418] text-[#B91C1C] dark:text-[#FCA5A5] flex items-center justify-center hover:bg-[#FEE2E2] dark:hover:bg-[#4C1A20]"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div>
                <label htmlFor="hc-img-caption-fallback" className="block text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1] mb-1">
                  التعليق الافتراضي (يظهر للشرائح التي بدون تعليق مخصص)
                </label>
                <input
                  id="hc-img-caption-fallback"
                  type="text"
                  maxLength={120}
                  value={heroImageCaption}
                  onChange={(e) => onChangeHeroImageCaption(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#203959] px-3 py-2 text-xs bg-white dark:bg-[#13263E] dark:text-[#F1F5F9]"
                />
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
