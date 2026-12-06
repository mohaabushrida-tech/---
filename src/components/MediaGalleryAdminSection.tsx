import { Camera, Eye, EyeOff, ImagePlus, Paintbrush, Search, Trash2 } from 'lucide-react';
import { useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import { SEED_UNION_SETTINGS } from '../data/seedData';
import {
  deleteMediaPhoto,
  updateMediaPhotoVisibility,
  uploadMediaPhoto,
} from '../services/itsuService';
import type {
  Committee,
  MediaPhoto,
  PermissionKey,
  UnionSettings,
  UserRole,
} from '../types/itsu';
import { formatFirestoreUiError } from '../utils/errorMessages';
import { hasPermission, validateMediaPhotoInput } from '../utils/rbac';
import { useConfirm } from './ConfirmDialog';
import { HomeCustomizerPanel } from './HomeCustomizerPanel';

interface MediaGalleryAdminSectionProps {
  mediaPhotos: MediaPhoto[];
  committees?: Committee[];
  unionSettings?: UnionSettings;
  userUid: string | null;
  userName: string | null;
  userRole: UserRole;
  grantedPermissions: PermissionKey[];
  onRequireAuth: () => void;
}

async function compressImageFileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('تعذر قراءة ملف الصورة.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('الملف المحدد ليس صورة صالحة.'));
      img.onload = () => {
        const maxWidth = 1200;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('تعذر معالجة الصورة في المتصفح.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);

        let quality = 0.82;
        let dataUrl = canvas.toDataURL('image/jpeg', quality);
        while (dataUrl.length > 320000 && quality > 0.35) {
          quality -= 0.12;
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function MediaGalleryAdminSection({
  mediaPhotos,
  committees = [],
  unionSettings = SEED_UNION_SETTINGS,
  userUid,
  userName,
  userRole,
  grantedPermissions,
  onRequireAuth,
}: MediaGalleryAdminSectionProps) {
  const confirm = useConfirm();
  const canManageMedia = hasPermission(userRole, grantedPermissions, 'media_gallery');

  const [mediaTab, setMediaTab] = useState<'gallery' | 'home_customizer'>('gallery');
  const [title, setTitle] = useState('');
  const [projectTag, setProjectTag] = useState('لجنة الإعلام والهوية البصرية');
  const [caption, setCaption] = useState('');
  const [isFeaturedPublic, setIsFeaturedPublic] = useState(true);
  const [imageDataUrl, setImageDataUrl] = useState('');
  const [fileError, setFileError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [visibilityFilter, setVisibilityFilter] = useState<'all' | 'public' | 'hidden'>('all');

  const presetTags = useMemo(
    () =>
      Array.from(
        new Set([
          'لجنة الإعلام والهوية البصرية',
          ...committees.filter((c) => c.isActive !== false).map((c) => c.name),
          'مشاريع تقنية',
          'الأنشطة الطلابية',
        ])
      ),
    [committees]
  );

  const filteredPhotos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return mediaPhotos.filter((photo) => {
      const matchVis =
        visibilityFilter === 'all' ||
        (visibilityFilter === 'public' && photo.isFeaturedPublic) ||
        (visibilityFilter === 'hidden' && !photo.isFeaturedPublic);
      const matchQuery =
        !q ||
        photo.title.toLowerCase().includes(q) ||
        photo.projectTag.toLowerCase().includes(q) ||
        photo.caption.toLowerCase().includes(q);
      return matchVis && matchQuery;
    });
  }, [mediaPhotos, searchQuery, visibilityFilter]);

  if (!canManageMedia) {
    return (
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-8 text-center space-y-2">
        <Camera className="w-8 h-8 text-[#475569] mx-auto" aria-hidden="true" />
        <h1 className="font-display text-xl font-bold text-[#0F172A]">
          لوحة إدارة صور فريق الإعلام
        </h1>
        <p className="text-sm text-[#475569]">
          هذا القسم مخصص لرئيس الاتحاد وأعضاء فريق الإعلام المصرح لهم برفع وإدارة صور المشاريع.
        </p>
      </div>
    );
  }

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    setFileError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setFileError('يرجى اختيار صورة بصيغة JPEG أو PNG أو WebP.');
      return;
    }
    try {
      const compressed = await compressImageFileToDataUrl(file);
      setImageDataUrl(compressed);
    } catch (err) {
      setFileError(formatFirestoreUiError(err, 'حدث خطأ أثناء معالجة الصورة.'));
    }
  };

  const handleUploadSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFileError(null);
    setFeedback(null);

    if (!userUid) {
      onRequireAuth();
      return;
    }

    const validationError = validateMediaPhotoInput({
      title,
      projectTag,
      caption,
      imageDataUrl,
    });
    if (validationError) {
      setFileError(validationError);
      return;
    }

    const confirmed = await confirm({
      title: 'تأكيد رفع الصورة إلى المعرض',
      message: `هل تريد رفع صورة «${title.trim()}» إلى معرض الاتحاد${isFeaturedPublic ? ' وعرضها للزوار فوراً' : ''}؟`,
      confirmLabel: 'رفع الصورة',
    });
    if (!confirmed) return;

    setSubmitting(true);
    try {
      await uploadMediaPhoto({
        title,
        projectTag,
        caption,
        imageDataUrl,
        isFeaturedPublic,
        uploadedByUid: userUid,
        uploaderName: userName || 'فريق الإعلام · ITSU',
      });
      setTitle('');
      setCaption('');
      setImageDataUrl('');
      setFeedback('تم رفع الصورة وتحديث معرض المشاريع بنجاح.');
    } catch (err) {
      setFileError(formatFirestoreUiError(err, 'تعذر رفع الصورة إلى المعرض.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleVisibility = async (photo: MediaPhoto) => {
    setFileError(null);
    const nextPublic = !photo.isFeaturedPublic;
    const confirmed = await confirm({
      title: nextPublic ? 'تأكيد عرض الصورة للزوار' : 'تأكيد إخفاء الصورة عن الزوار',
      message: nextPublic
        ? `هل تريد إظهار صورة «${photo.title}» في المعرض العام للزوار؟`
        : `هل تريد إخفاء صورة «${photo.title}» من الواجهة العامة مؤقتاً؟`,
      confirmLabel: nextPublic ? 'عرض للزوار' : 'إخفاء من الواجهة',
    });
    if (!confirmed) return;
    try {
      await updateMediaPhotoVisibility(photo, nextPublic);
      setFeedback(nextPublic ? 'تم إظهار الصورة في الواجهة العامة.' : 'تم إخفاء الصورة من الواجهة العامة.');
    } catch (err) {
      setFileError(formatFirestoreUiError(err, 'تعذر تحديث حالة عرض الصورة.'));
    }
  };

  const handleDeletePhoto = async (photo: MediaPhoto) => {
    setFileError(null);
    const confirmed = await confirm({
      title: 'تأكيد حذف الصورة نهائياً',
      message: `هل أنت متأكد من حذف صورة «${photo.title}» من معرض الاتحاد؟ لا يمكن التراجع عن الحذف.`,
      confirmLabel: 'حذف نهائي',
      tone: 'danger',
    });
    if (!confirmed) return;
    try {
      await deleteMediaPhoto(photo.id);
      setFeedback('تم حذف الصورة من المعرض بنجاح.');
    } catch (err) {
      setFileError(formatFirestoreUiError(err, 'تعذر حذف الصورة من المعرض.'));
    }
  };

  return (
    <div className="space-y-7">
      {/* Editorial Header + Media/Customizer Switcher */}
      <div className="border-b border-[#E2E8F0] pb-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <div className="text-xs font-semibold itsu-accent-text">
              لوحة فريق الإعلام · إدارة المعرض وتخصيص الواجهة
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold itsu-primary-text">
              معرض الإعلام وتخصيص الواجهة الرئيسية
            </h1>
            <p className="text-sm text-[#475569] max-w-2xl">
              ارفع صور الفعاليات للمعرض العام أو خصّص ألوان ونصوص وترتيب أقسام الصفحة الرئيسية للطلبة.
            </p>
          </div>
          <div className="text-xs font-mono-tabular text-[#475569] shrink-0">
            إجمالي المعرض: {mediaPhotos.length}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="أقسام معرض الإعلام">
          <button
            type="button"
            role="tab"
            aria-selected={mediaTab === 'gallery'}
            onClick={() => setMediaTab('gallery')}
            className={`min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-bold border transition-colors ${
              mediaTab === 'gallery'
                ? 'itsu-btn-theme border-transparent'
                : 'bg-white border-[#CBD5E1] text-[#334155] hover:border-[#0284C7]'
            }`}
          >
            <Camera className="w-4 h-4" aria-hidden="true" />
            <span>معرض الصور والتوثيق ({mediaPhotos.length})</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mediaTab === 'home_customizer'}
            onClick={() => setMediaTab('home_customizer')}
            className={`min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-bold border transition-colors ${
              mediaTab === 'home_customizer'
                ? 'itsu-btn-theme border-transparent'
                : 'bg-white border-[#CBD5E1] text-[#334155] hover:border-[#0284C7]'
            }`}
          >
            <Paintbrush className="w-4 h-4" aria-hidden="true" />
            <span>تخصيص الواجهة الرئيسية والألوان</span>
          </button>
        </div>
      </div>

      {mediaTab === 'home_customizer' ? (
        <HomeCustomizerPanel
          unionSettings={unionSettings}
          mediaPhotos={mediaPhotos}
          userUid={userUid}
          onFeedback={(msg) => setFeedback(msg)}
        />
      ) : (
        <>
      {/* Upload Form Sheet */}
      <section className="bg-white border border-[#E2E8F0] rounded-xl p-6 sm:p-8 space-y-6">
        {fileError && (
          <div role="alert" className="p-3.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs font-medium text-[#B91C1C]">
            {fileError}
          </div>
        )}
        {feedback && (
          <div role="status" className="p-3.5 rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-xs font-medium text-[#047857]">
            {feedback}
          </div>
        )}

        <form onSubmit={handleUploadSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-4">
            <div>
              <label htmlFor="med-title" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                عنوان المشروع أو النشاط
              </label>
              <input
                id="med-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="مثال: ختام هاكاثون الحرم الذكي"
                className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="med-tag" className="block text-xs font-semibold text-[#0F172A]">
                تصنيف اللجنة أو المشروع
              </label>
              <select
                aria-label="اختيار تصنيف جاهز للجنة أو المشروع"
                value={presetTags.includes(projectTag) ? projectTag : ''}
                onChange={(e) => {
                  if (e.target.value) setProjectTag(e.target.value);
                }}
                className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-xs bg-white focus:border-[#0284C7]"
              >
                <option value="">اختيار سريع من اللجان أو كتابة تصنيف مخصص...</option>
                {presetTags.map((tag) => (
                  <option key={tag} value={tag}>
                    {tag}
                  </option>
                ))}
              </select>
              <input
                id="med-tag"
                type="text"
                value={projectTag}
                onChange={(e) => setProjectTag(e.target.value)}
                placeholder="أو اكتب تصنيفاً مخصصاً..."
                className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
              />
            </div>

            <div>
              <label htmlFor="med-cap" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                وصف مختصر للتوثيق
              </label>
              <textarea
                id="med-cap"
                rows={3}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="اكتب وصفاً موجزاً يوضح تفاصيل الفعالية أو الإنجاز..."
                className="w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm focus:border-[#0284C7] focus:outline-2 focus:outline-[#0284C7]/20"
              />
            </div>

            <div>
              <label htmlFor="med-file" className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                اختيار ملف الصورة (JPEG / PNG / WebP)
              </label>
              <input
                id="med-file"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="block w-full text-xs text-[#475569] file:ml-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-[#0F172A] file:text-white file:text-xs file:font-semibold hover:file:bg-[#1E293B]"
              />
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#0F172A] cursor-pointer">
              <input
                type="checkbox"
                checked={isFeaturedPublic}
                onChange={(e) => setIsFeaturedPublic(e.target.checked)}
                className="rounded border-[#CBD5E1]"
              />
              <span>عرض هذه الصورة في الواجهة العامة للزوار فور الرفع</span>
            </label>

            <div>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#047857] text-white text-sm font-semibold hover:bg-[#065F46] disabled:opacity-60 transition-colors"
              >
                <ImagePlus className="w-4 h-4" aria-hidden="true" />
                <span>{submitting ? 'جارٍ الرفع...' : 'رفع الصورة إلى المعرض'}</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-2.5">
            <div className="text-xs font-semibold text-[#475569]">معاينة الصورة قبل النشر</div>
            {imageDataUrl ? (
              <div className="space-y-2">
                <img
                  src={imageDataUrl}
                  alt="معاينة الصورة المختارة"
                  className="w-full aspect-[4/3] object-cover rounded-xl border border-[#E2E8F0]"
                />
                <div className="text-[11px] font-mono-tabular text-[#047857]">
                  الحجم المضغوط: {Math.round(imageDataUrl.length / 1024)} KB
                </div>
              </div>
            ) : (
              <div className="aspect-[4/3] rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] flex items-center justify-center text-xs text-[#475569]">
                اختر صورة لعرض المعاينة
              </div>
            )}
          </div>
        </form>
      </section>

      {/* Media Management Grid */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="font-display text-xl font-bold text-[#0F172A]">
            الصور المسجلة في المعرض (<span className="font-mono-tabular">{filteredPhotos.length}</span>)
          </h2>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#475569] absolute right-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="بحث بالعنوان أو التصنيف..."
                className="rounded-lg border border-[#CBD5E1] pr-8 pl-3 py-1.5 text-xs bg-white focus:border-[#0284C7]"
              />
            </div>
            <select
              aria-label="تصفية ظهور الصور"
              value={visibilityFilter}
              onChange={(e) => setVisibilityFilter(e.target.value as 'all' | 'public' | 'hidden')}
              className="rounded-lg border border-[#CBD5E1] px-3 py-1.5 text-xs bg-white focus:border-[#0284C7]"
            >
              <option value="all">كل الصور</option>
              <option value="public">ظاهرة للزوار</option>
              <option value="hidden">مخفية عن الزوار</option>
            </select>
          </div>
        </div>

        {filteredPhotos.length === 0 ? (
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-8 text-center text-xs text-[#475569]">
            لا توجد صور مطابقة لمعايير البحث والتصفية.
          </div>
        ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPhotos.map((photo) => (
            <article
              key={photo.id}
              className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden flex flex-col justify-between"
            >
              <div>
                <img
                  src={photo.imageDataUrl}
                  alt={photo.title}
                  referrerPolicy="no-referrer"
                  className="w-full aspect-[4/3] object-cover bg-[#0F172A]"
                />
                <div className="p-5 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[#0369A1] font-semibold">{photo.projectTag}</span>
                    <span
                      className={
                        photo.isFeaturedPublic
                          ? 'text-[#047857] font-semibold'
                          : 'text-[#475569]'
                      }
                    >
                      {photo.isFeaturedPublic ? 'ظاهرة للزوار' : 'مخفية عن الزوار'}
                    </span>
                  </div>
                  <h3 className="font-display text-base font-bold text-[#0F172A]">
                    {photo.title}
                  </h3>
                  <p className="text-xs text-[#475569] line-clamp-2 leading-relaxed">
                    {photo.caption}
                  </p>
                </div>
              </div>

              <div className="px-5 py-3.5 border-t border-[#E2E8F0] flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => void handleToggleVisibility(photo)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0369A1] hover:underline"
                >
                  {photo.isFeaturedPublic ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>إخفاء من الواجهة</span>
                    </>
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>عرض للزوار</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => void handleDeletePhoto(photo)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#B91C1C] hover:underline"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>حذف</span>
                </button>
              </div>
            </article>
          ))}
        </div>
        )}
      </section>
        </>
      )}
    </div>
  );
}
