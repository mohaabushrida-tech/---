/**
 * المنطق المساعد · اللجان والمهام واستوديوهات العمل
 * أبرز الصادرات: GarmentSizeRow، ApparelMaterialSpec، DEFAULT_GARMENT_SIZE_MATRIX، APPAREL_MATERIAL_SPECS، GarmentMeasurementField
 */
export interface GarmentSizeRow {
  size: string;
  label: string;
  chestCm: number;
  lengthCm: number;
  sleeveCm: number;
  shoulderCm: number;
  crestCm: number;
}

export interface ApparelMaterialSpec {
  id: string;
  category: 'formal' | 'campaigns' | 'hackathon' | 'volunteering' | 'media' | 'accessories';
  fabricName: string;
  gsmWeight: string;
  finishMethod: string;
  careNote: string;
}

export const DEFAULT_GARMENT_SIZE_MATRIX: GarmentSizeRow[] = [
  { size: 'XS', label: 'صغير جداً', chestCm: 47, lengthCm: 66, sleeveCm: 20, shoulderCm: 41, crestCm: 6.5 },
  { size: 'S', label: 'صغير', chestCm: 50, lengthCm: 69, sleeveCm: 21, shoulderCm: 43, crestCm: 7.0 },
  { size: 'M', label: 'متوسط', chestCm: 53, lengthCm: 72, sleeveCm: 22, shoulderCm: 45, crestCm: 7.0 },
  { size: 'L', label: 'كبير', chestCm: 56, lengthCm: 74, sleeveCm: 23, shoulderCm: 47, crestCm: 7.5 },
  { size: 'XL', label: 'كبير جداً', chestCm: 59, lengthCm: 76, sleeveCm: 24, shoulderCm: 49, crestCm: 7.5 },
  { size: '2XL', label: '2XL', chestCm: 63, lengthCm: 78, sleeveCm: 25, shoulderCm: 51, crestCm: 8.0 },
  { size: '3XL', label: '3XL', chestCm: 67, lengthCm: 80, sleeveCm: 26, shoulderCm: 53, crestCm: 8.0 },
];

export const APPAREL_MATERIAL_SPECS: ApparelMaterialSpec[] = [
  {
    id: 'blazer',
    category: 'formal',
    fabricName: 'صوف تويل مخلوط ببطانة ساتان كاملة',
    gsmWeight: '295 GSM',
    finishMethod: 'خياطة AMF بالياقة + دبوس مينا مصقول 2 سم',
    careNote: 'تنظيف جاف للحفاظ على بنية الكتف والطية',
  },
  {
    id: 'oxford',
    category: 'formal',
    fabricName: 'قطن أكسفورد ممشط مضاد للتجعد',
    gsmWeight: '155 GSM',
    finishMethod: 'تطريز حاسوبي عالي الكثافة على الجيب والكم',
    careNote: 'غسيل بارد 30°م مع كي بالبخار المتوسط',
  },
  {
    id: 'polo',
    category: 'campaigns',
    fabricName: 'قطن بيكيه مسامي مزدوج النسيج',
    gsmWeight: '220 GSM',
    finishMethod: 'ياقة منسوجة بحافة زمردية + تطريز صدر 7 سم',
    careNote: 'يثبت اللون مع الغسيل المقلوب دون مبيضات',
  },
  {
    id: 'vest',
    category: 'campaigns',
    fabricName: 'ريبستوب نايلون مقاوم للتمزق والبلل',
    gsmWeight: '185 GSM',
    finishMethod: 'شريط عاكس 1.5 سم + سحابات YKK معدنية',
    careNote: 'تنظيف موضعي أو غسيل يدوي لطيف',
  },
  {
    id: 'hoodie',
    category: 'hackathon',
    fabricName: 'قطن فليس ثقيل مبطن ناعم',
    gsmWeight: '380 GSM',
    finishMethod: 'طبعة سيلك سكرين حرارية 12 سم + أساور مضلعة',
    careNote: 'غسيل 30°م بالمقلوب دون تجفيف حراري عالٍ',
  },
  {
    id: 'windbreaker',
    category: 'volunteering',
    fabricName: 'تاسلان بوليستر مقاوم للرياح والرذاذ',
    gsmWeight: '160 GSM',
    finishMethod: 'طباعة فينيل حراري عالية التباين + شارة ذراع قماشية',
    careNote: 'تجفيف هوائي طبيعي وعدم الكي المباشر على الطبعة',
  },
];

export type GarmentMeasurementField =
  | 'chestCm'
  | 'lengthCm'
  | 'sleeveCm'
  | 'shoulderCm'
  | 'crestCm';

export function updateGarmentSizeRow(
  rows: GarmentSizeRow[],
  index: number,
  field: GarmentMeasurementField,
  rawValue: number | string
): GarmentSizeRow[] {
  const numeric = typeof rawValue === 'number' ? rawValue : Number(rawValue);
  if (!Number.isFinite(numeric)) {
    return rows;
  }

  const clamped =
    field === 'crestCm'
      ? Math.max(2, Math.min(20, Math.round(numeric * 10) / 10))
      : Math.max(12, Math.min(140, Math.round(numeric * 10) / 10));

  return rows.map((row, i) => (i === index ? { ...row, [field]: clamped } : row));
}

export function calculateSignageExportPixels(
  widthCm: number,
  heightCm: number,
  targetWidthPx = 2200
): { widthPx: number; heightPx: number; aspectRatio: number } {
  const safeW = Math.max(10, Number.isFinite(widthCm) ? widthCm : 100);
  const safeH = Math.max(10, Number.isFinite(heightCm) ? heightCm : 100);
  const clampedTarget = Math.max(600, Math.min(3200, Math.round(targetWidthPx)));
  const ratio = safeW / safeH;

  let widthPx = clampedTarget;
  let heightPx = Math.round(widthPx / ratio);

  if (heightPx > 3200) {
    heightPx = 3200;
    widthPx = Math.max(400, Math.round(heightPx * ratio));
  } else if (heightPx < 360) {
    heightPx = 360;
    widthPx = Math.min(3200, Math.round(heightPx * ratio));
  }

  return {
    widthPx,
    heightPx,
    aspectRatio: Number(ratio.toFixed(3)),
  };
}

export function formatCmDimensions(widthCm: number, heightCm: number): string {
  const w = Math.max(1, Math.round(widthCm));
  const h = Math.max(1, Math.round(heightCm));
  return `${w} × ${h} سم`;
}
