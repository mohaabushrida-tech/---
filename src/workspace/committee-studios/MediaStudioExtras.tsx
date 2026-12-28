/**
 * مساحة فريق الاتحاد · أدوات اللجان التخصصية
 * أبرز الصادرات: MediaStudioExtras
 */
import { Camera, Check, Copy, Palette } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { MediaPhoto } from '../../types/itsu';
import { ITSU_BRAND_SWATCHES, ITSU_MEDIA_DIMENSIONS } from '../../utils/committees/studioCore';
import { useToast } from '../../core/ui/ToastProvider';
import { StudioCrossInbox } from './StudioCrossInbox';

interface MediaStudioExtrasProps {
  mediaPhotos: MediaPhoto[];
  canManage: boolean;
  userUid: string;
}

export function MediaStudioExtras({
  mediaPhotos,
  canManage,
  userUid,
}: MediaStudioExtrasProps) {
  const toast = useToast();
  const [selectedFolder, setSelectedFolder] = useState<'inbox' | 'archive' | 'identity'>('inbox');
  const [archiveQuery, setArchiveQuery] = useState('');
  const [copiedHex, setCopiedHex] = useState<string | null>(null);

  const groupedArchive = useMemo(() => {
    const q = archiveQuery.trim().toLowerCase();
    const map = new Map<string, MediaPhoto[]>();
    for (const photo of mediaPhotos) {
      const eventKey = photo.projectTag?.trim() || 'تغطيات عامة';
      if (q && !`${photo.title} ${photo.caption ?? ''} ${eventKey}`.toLowerCase().includes(q)) {
        continue;
      }
      const list = map.get(eventKey) ?? [];
      list.push(photo);
      map.set(eventKey, list);
    }
    return Array.from(map.entries()).map(([group, photos]) => ({
      group,
      photos: photos.sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? '')),
    }));
  }, [mediaPhotos, archiveQuery]);

  const handleCopyHex = async (hex: string) => {
    try {
      await navigator.clipboard.writeText(hex);
      setCopiedHex(hex);
      toast.success('تم نسخ اللون', hex);
      setTimeout(() => setCopiedHex(null), 1500);
    } catch {
      toast.error('تعذر النسخ', hex);
    }
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#F1F5F9] dark:bg-[#102038] w-fit">
        {(
          [
            { id: 'inbox', label: 'صندوق طلبات التصميم' },
            { id: 'archive', label: 'أرشيف التغطيات المفهرس' },
            { id: 'identity', label: 'دليل مقاسات وألوان الهوية' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSelectedFolder(tab.id)}
            className={`min-h-[38px] px-3.5 rounded-md text-xs font-bold transition-colors whitespace-nowrap ${
              selectedFolder === tab.id
                ? 'bg-[#6D28D9] text-white'
                : 'text-[#334155] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {selectedFolder === 'inbox' && (
        <StudioCrossInbox
          studioId="media"
          title="صندوق استقبال طلبات التصميم والتغطية من كل اللجان"
          canManage={canManage}
          userUid={userUid}
        />
      )}

      {selectedFolder === 'archive' && (
        <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E2E8F0] dark:border-[#203959]">
            <div className="flex items-center gap-2">
              <Camera className="w-4 h-4 text-[#6D28D9] dark:text-[#C4B5FD]" aria-hidden="true" />
              <h3 className="font-display text-sm sm:text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                أرشيف الصور والتغطيات مفهرساً حسب الفعالية
              </h3>
            </div>
            <input
              type="search"
              value={archiveQuery}
              onChange={(e) => setArchiveQuery(e.target.value)}
              placeholder="ابحث بالفعالية أو العنوان..."
              className="min-h-[38px] w-full sm:w-64 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0B1728] px-3 text-xs text-[#0F172A] dark:text-[#F1F5F9]"
            />
          </div>

          {groupedArchive.length === 0 ? (
            <div className="py-8 text-center text-xs text-[#64748B] dark:text-[#94A3B8]">
              لا توجد صور وتغطيات مطابقة للبحث في الأرشيف حالياً.
            </div>
          ) : (
            <div className="space-y-5">
              {groupedArchive.map(({ group, photos }) => (
                <div key={group} className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                    <span>{group}</span>
                    <span className="font-mono-tabular text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                      {photos.length} صورة
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                    {photos.map((photo) => (
                      <figure
                        key={photo.id}
                        className="rounded-lg overflow-hidden border border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#0B1728]"
                      >
                        <img
                          src={photo.imageDataUrl}
                          alt={photo.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-24 object-cover"
                        />
                        <figcaption className="p-2 text-[11px] font-semibold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                          {photo.title}
                        </figcaption>
                      </figure>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {selectedFolder === 'identity' && (
        <div className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 space-y-6">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              <Palette className="w-4 h-4 text-[#6D28D9] dark:text-[#C4B5FD]" aria-hidden="true" />
              <span>لوحة ألوان هوية الاتحاد واللجان</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {ITSU_BRAND_SWATCHES.map((sw) => (
                <button
                  key={sw.hex}
                  type="button"
                  onClick={() => void handleCopyHex(sw.hex)}
                  className="flex items-center gap-3 p-3 rounded-lg border border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#0B1728] hover:border-[#6D28D9] text-right transition-colors"
                >
                  <span
                    className="w-10 h-10 rounded-md shrink-0 border border-black/10"
                    style={{ backgroundColor: sw.hex }}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                      {sw.name}
                    </div>
                    <div className="text-[11px] text-[#475569] dark:text-[#94A3B8] truncate">
                      {sw.usage}
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 font-mono-tabular text-[11px] text-[#6D28D9] dark:text-[#C4B5FD] shrink-0">
                    {copiedHex === sw.hex ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {sw.hex}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3 pt-4 border-t border-[#E2E8F0] dark:border-[#203959]">
            <h4 className="text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              جدول المقاسات الرسمية للمنصات والمطبوعات
            </h4>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#CBD5E1] dark:border-[#203959] text-[#475569] dark:text-[#94A3B8]">
                    <th className="py-2.5 px-3 text-right font-semibold">القالب</th>
                    <th className="py-2.5 px-3 text-right font-semibold">الأبعاد</th>
                    <th className="py-2.5 px-3 text-right font-semibold">النسبة / الدقة</th>
                    <th className="py-2.5 px-3 text-right font-semibold">ملاحظة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#203959]">
                  {ITSU_MEDIA_DIMENSIONS.map((dim) => (
                    <tr key={dim.format}>
                      <td className="py-2.5 px-3 font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                        {dim.format}
                      </td>
                      <td className="py-2.5 px-3 font-mono-tabular text-[#0369A1] dark:text-[#38BDF8]" dir="ltr">
                        {dim.size}
                      </td>
                      <td className="py-2.5 px-3 font-mono-tabular text-[#334155] dark:text-[#CBD5E1]">
                        {dim.ratio}
                      </td>
                      <td className="py-2.5 px-3 text-[#475569] dark:text-[#94A3B8]">
                        {dim.note}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
