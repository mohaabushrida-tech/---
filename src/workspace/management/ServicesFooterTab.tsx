/**
 * مساحة فريق الاتحاد · إدارة الاتحاد وتخصيص البوابة
 * أبرز الصادرات: ServicesFooterTab
 */
import { Columns, LayoutGrid } from 'lucide-react';
import type { HomeCtaTarget, HomeServiceCardConfig } from '../../types/itsu';
import { HOME_CTA_TARGETS } from '../../utils/portal/homeConfig';

interface ServicesFooterTabProps {
  servicesGridColumns: 2 | 4;
  serviceCards: HomeServiceCardConfig[];
  footerSummary: string;
  onChangeColumns: (cols: 2 | 4) => void;
  onUpdateServiceCard: (
    id: HomeServiceCardConfig['id'],
    patch: Partial<HomeServiceCardConfig>
  ) => void;
  onChangeFooterSummary: (val: string) => void;
}

export function ServicesFooterTab({
  servicesGridColumns,
  serviceCards,
  footerSummary,
  onChangeColumns,
  onUpdateServiceCard,
  onChangeFooterSummary,
}: ServicesFooterTabProps) {
  return (
    <>
      <section className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] dark:border-[#203959] pb-3">
          <div>
            <h3 className="font-display text-sm sm:text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              تخصيص بطاقات الخدمات السريعة
            </h3>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-0.5">
              عدّل نصوص ووجهة كل بطاقة أو اختر عدد الأعمدة على سطح المكتب.
            </p>
          </div>
          <div className="inline-flex items-center gap-1 bg-[#F8FAFC] dark:bg-[#13263E] border border-[#E2E8F0] dark:border-[#203959] rounded-lg p-1 text-xs">
            <button
              type="button"
              onClick={() => onChangeColumns(4)}
              className={`px-2.5 py-1 rounded-md font-bold inline-flex items-center gap-1 ${
                servicesGridColumns === 4 ? 'itsu-btn-primary' : 'text-[#475569] dark:text-[#CBD5E1]'
              }`}
            >
              <Columns className="w-3 h-3" aria-hidden="true" />
              <span>4 أعمدة</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeColumns(2)}
              className={`px-2.5 py-1 rounded-md font-bold inline-flex items-center gap-1 ${
                servicesGridColumns === 2 ? 'itsu-btn-primary' : 'text-[#475569] dark:text-[#CBD5E1]'
              }`}
            >
              <LayoutGrid className="w-3 h-3" aria-hidden="true" />
              <span>عمودان</span>
            </button>
          </div>
        </div>

        <div className="space-y-3">
          {serviceCards.map((card, i) => (
            <div
              key={card.id}
              className={`rounded-xl border p-3.5 space-y-2.5 ${
                card.visible
                  ? 'border-[#E2E8F0] dark:border-[#203959] bg-white dark:bg-[#102036]'
                  : 'border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#0B1726] opacity-70'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  البطاقة {i + 1}: {card.title}
                </span>
                <label className="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer text-[#0F172A] dark:text-[#F1F5F9]">
                  <input
                    type="checkbox"
                    checked={card.visible}
                    onChange={(e) => onUpdateServiceCard(card.id, { visible: e.target.checked })}
                    className="rounded border-[#94A3B8]"
                  />
                  <span>{card.visible ? 'ظاهرة' : 'مخفية'}</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  maxLength={60}
                  value={card.title}
                  onChange={(e) => onUpdateServiceCard(card.id, { title: e.target.value })}
                  aria-label={`عنوان البطاقة ${i + 1}`}
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#203959] px-2.5 py-1.5 text-xs font-semibold bg-white dark:bg-[#13263E] dark:text-[#F1F5F9]"
                />
                <select
                  value={card.target}
                  onChange={(e) =>
                    onUpdateServiceCard(card.id, { target: e.target.value as HomeCtaTarget })
                  }
                  aria-label={`وجهة البطاقة ${i + 1}`}
                  className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#203959] px-2.5 py-1.5 text-xs bg-[#F8FAFC] dark:bg-[#13263E] dark:text-[#F1F5F9]"
                >
                  {HOME_CTA_TARGETS.map((t) => (
                    <option key={t.id} value={t.id}>
                      الوجهة: {t.label}
                    </option>
                  ))}
                </select>
              </div>
              <input
                type="text"
                maxLength={140}
                value={card.description}
                onChange={(e) => onUpdateServiceCard(card.id, { description: e.target.value })}
                aria-label={`وصف البطاقة ${i + 1}`}
                className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#203959] px-2.5 py-1.5 text-xs bg-white dark:bg-[#13263E] dark:text-[#F1F5F9]"
              />
            </div>
          ))}
        </div>
      </section>

      <section className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 space-y-2.5">
        <label htmlFor="hc-footer" className="block font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9]">
          سطر التعريف أسفل الموقع (التذييل)
        </label>
        <input
          id="hc-footer"
          type="text"
          maxLength={220}
          value={footerSummary}
          onChange={(e) => onChangeFooterSummary(e.target.value)}
          className="w-full rounded-lg border border-[#CBD5E1] dark:border-[#203959] px-3 py-2 text-xs bg-white dark:bg-[#13263E] dark:text-[#F1F5F9]"
        />
      </section>
    </>
  );
}
