/**
 * مساحة فريق الاتحاد · استوديو الإعلام والهوية البصرية
 * أبرز الصادرات: ApparelSizeAndSpecsSection
 */
import { Layers, RotateCcw, Ruler } from 'lucide-react';
import {
  APPAREL_MATERIAL_SPECS,
  type GarmentMeasurementField,
  type GarmentSizeRow,
} from '../../utils/committees/studioSpecs';

interface ApparelSizeAndSpecsSectionProps {
  readOnlyCatalog: boolean;
  sizeMatrix: GarmentSizeRow[];
  onUpdateSizeCell: (idx: number, field: GarmentMeasurementField, rawVal: string) => void;
  onResetSizes: () => void;
}

export function ApparelSizeAndSpecsSection({
  readOnlyCatalog,
  sizeMatrix,
  onUpdateSizeCell,
  onResetSizes,
}: ApparelSizeAndSpecsSectionProps) {
  return (
    <>
      {/* Material GSM & Manufacturing Matrix */}
      <section className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-6 space-y-4 itsu-print-block">
        <div className="flex items-center gap-2 border-b border-[#E2E8F0] dark:border-[#203959] pb-3">
          <Layers className="w-5 h-5 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
          <div>
            <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              مواصفات الأقمشة والخامات القياسية للتوريد والتصنيع
            </h3>
            <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
              كثافة النسيج المعتمدة (GSM) وطرق التطريز والحفر والتثبيت الحراري لضمان تطابق المظهر الواقعي.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
          {APPAREL_MATERIAL_SPECS.map((item) => (
            <div
              key={item.id}
              className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959] space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">{item.fabricName}</span>
                <span className="font-mono-tabular font-bold text-[#0369A1] dark:text-[#38BDF8]">{item.gsmWeight}</span>
              </div>
              <div className="text-[#475569] dark:text-[#CBD5E1]">{item.finishMethod}</div>
              <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8] pt-1 border-t border-[#E2E8F0] dark:border-[#203959]">
                {item.careNote}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Interactive Editable Size Matrix & Embroidery Placement Specs */}
      <section className="bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-6 space-y-4 itsu-print-block">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] dark:border-[#203959] pb-3">
          <div className="flex items-center gap-2">
            <Ruler className="w-5 h-5 text-[#0284C7] dark:text-[#38BDF8]" aria-hidden="true" />
            <div>
              <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                جدول المقاسات المعيارية وأبعاد التطريز بالسنتيمتر (XS – 3XL)
              </h3>
              <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
                {readOnlyCatalog
                  ? 'الأبعاد المعتمدة بالسنتيمتر لاختيار المقاس المناسب قبل الاستلام.'
                  : 'يمكنك تعديل أي مقاس بالسنتيمتر مباشرة قبل طباعة أمر التوريد للخياط أو المطبعة.'}
              </p>
            </div>
          </div>
          {!readOnlyCatalog && (
            <button
              type="button"
              onClick={onResetSizes}
              className="print:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#102238] text-xs font-semibold text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>استعادة المقاسات الافتراضية</span>
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse min-w-[640px]">
            <thead>
              <tr className="bg-[#0F172A] dark:bg-[#091322] text-white">
                <th className="p-2.5 text-right rounded-tr-lg">المقاس</th>
                <th className="p-2.5 text-right">التوصيف</th>
                <th className="p-2.5 text-center">عرض الصدر (سم)</th>
                <th className="p-2.5 text-center">الطول الكلي (سم)</th>
                <th className="p-2.5 text-center">طول الكم (سم)</th>
                <th className="p-2.5 text-center">عرض الكتف (سم)</th>
                <th className="p-2.5 text-center rounded-tl-lg">عرض الشعار الصدري (سم)</th>
              </tr>
            </thead>
            <tbody>
              {sizeMatrix.map((row, idx) => (
                <tr key={row.size} className="border-b border-[#E2E8F0] dark:border-[#203959] even:bg-[#F8FAFC] dark:even:bg-[#102238]/60">
                  <td className="p-2 font-mono-tabular font-bold text-[#0F172A] dark:text-[#F1F5F9]">{row.size}</td>
                  <td className="p-2 text-[#475569] dark:text-[#CBD5E1]">{row.label}</td>
                  {(
                    [
                      { field: 'chestCm', value: row.chestCm, label: `عرض الصدر لمقاس ${row.size}` },
                      { field: 'lengthCm', value: row.lengthCm, label: `الطول الكلي لمقاس ${row.size}` },
                      { field: 'sleeveCm', value: row.sleeveCm, label: `طول الكم لمقاس ${row.size}` },
                      { field: 'shoulderCm', value: row.shoulderCm, label: `عرض الكتف لمقاس ${row.size}` },
                      { field: 'crestCm', value: row.crestCm, label: `عرض الشعار لمقاس ${row.size}` },
                    ] as { field: GarmentMeasurementField; value: number; label: string }[]
                  ).map((col) => (
                    <td key={col.field} className="p-2 text-center">
                      {readOnlyCatalog ? (
                        <span
                          className={`font-mono-tabular ${
                            col.field === 'crestCm'
                              ? 'font-bold text-[#0369A1] dark:text-[#38BDF8]'
                              : 'font-semibold text-[#0F172A] dark:text-[#F1F5F9]'
                          }`}
                        >
                          {col.value}
                        </span>
                      ) : (
                        <input
                          type="number"
                          step={0.5}
                          min={col.field === 'crestCm' ? 2 : 12}
                          max={col.field === 'crestCm' ? 20 : 140}
                          value={col.value}
                          onChange={(e) => onUpdateSizeCell(idx, col.field, e.target.value)}
                          aria-label={col.label}
                          className={`w-16 text-center font-mono-tabular rounded border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0B1120] py-1 px-1.5 ${
                            col.field === 'crestCm'
                              ? 'font-semibold text-[#0369A1] dark:text-[#38BDF8]'
                              : 'text-[#0F172A] dark:text-[#F1F5F9]'
                          }`}
                        />
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Production Specs Strip */}
      <section className="bg-[#F8FAFC] dark:bg-[#102238] border border-[#E2E8F0] dark:border-[#203959] rounded-xl p-5 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs itsu-print-block">
        <div className="space-y-1">
          <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">تثبيت الشعار وجودة التطريز</div>
          <p className="text-[#475569] dark:text-[#CBD5E1]">
            تطريز حاسوبي (Embroidery) بملف SVG خالٍ من الظلال للبولو والقبعات، وحفر ليزري للمعدن والزمزمية والحافظة الجلدية.
          </p>
        </div>
        <div className="space-y-1">
          <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">أحجام الشعار المعتمدة على الملابس</div>
          <p className="text-[#475569] dark:text-[#CBD5E1]">
            دبوس السترة: 2 سم · جيب القميص التنفيذي: 5.5 سم · صدر البولو والمعطف: 7 سم · صدر الهودي: 12 سم · شريط التعليق: عرض 20 مم.
          </p>
        </div>
        <div className="space-y-1">
          <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">انضباط الألوان (60 / 30 / 10)</div>
          <p className="text-[#475569] dark:text-[#CBD5E1]">
            قاعدة كحلية أو بيضاء (60%)، تدرجات سماوية للجان الميدانية (30%)، ولمسة زمردية للتمييز (10%).
          </p>
        </div>
      </section>
    </>
  );
}
