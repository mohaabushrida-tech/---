/**
 * المنطق المساعد · أساسيات النظام والتحقق والأخطاء
 * أبرز الصادرات: certificateIssueSchema، eventGuestPassSchema، budgetEntrySchema، clientErrorTelemetrySchema، getFirstZodErrorMessage
 */
import { z } from 'zod';

export const certificateIssueSchema = z.object({
  recipientName: z
    .string()
    .trim()
    .min(3, 'يرجى إدخال اسم المستفيد من الشهادة (3 أحرف على الأقل).')
    .max(120, 'الاسم طويل جداً (الحد الأقصى 120 حرفاً).'),
  eventTitle: z
    .string()
    .trim()
    .min(3, 'يرجى إدخال عنوان الفعالية أو الدورة (3 أحرف على الأقل).')
    .max(160, 'عنوان الفعالية طويل جداً.'),
  roleSummary: z
    .string()
    .trim()
    .min(3, 'يرجى إدخال صفة المشاركة أو الإنجاز.')
    .max(140, 'وصف المشاركة طويل جداً.'),
  committeeName: z
    .string()
    .trim()
    .min(2, 'يرجى تحديد اللجنة المصدرة.')
    .max(100),
  issuedDateLabel: z
    .string()
    .trim()
    .min(3, 'يرجى إدخال تاريخ الإصدار.')
    .max(60),
});

export const eventGuestPassSchema = z.object({
  studentId: z
    .string()
    .trim()
    .min(4, 'رقم القيد الجامعي يجب أن يكون 4 خانات على الأقل.')
    .max(32, 'رقم القيد طويل جداً.')
    .regex(/^[A-Za-z0-9\-]+$/, 'رقم القيد يجب أن يحتوي على أرقام أو حروف إنجليزية بدون مسافات.'),
  studentName: z
    .string()
    .trim()
    .min(6, 'يرجى كتابة الاسم الرباعي أو الثلاثي كاملاً.')
    .max(120, 'الاسم طويل جداً.'),
  department: z
    .string()
    .trim()
    .min(2, 'يرجى اختيار القسم العلمي.')
    .max(80),
});

export const budgetEntrySchema = z.object({
  type: z.enum(['allocation', 'expense']),
  committeeId: z.string().trim().min(1, 'يرجى اختيار اللجنة.'),
  title: z
    .string()
    .trim()
    .min(3, 'يرجى كتابة بيان القيد المالي (3 أحرف على الأقل).')
    .max(160, 'البيان طويل جداً.'),
  amount: z.number().positive('المبلغ يجب أن يكون أكبر من صفر.').max(10_000_000),
  dateLabel: z.string().trim().min(3, 'يرجى إدخال التاريخ.').max(40),
  refNumber: z.string().trim().max(40).optional(),
  linkedEventId: z.string().trim().max(128).optional(),
  receiptUrl: z
    .string()
    .trim()
    .max(1024)
    .refine(
      (val) => !val || /^https:\/\/\S+$/i.test(val),
      'رابط الفاتورة يجب أن يكون رابط https مباشر وآمناً.'
    )
    .optional(),
});

export const clientErrorTelemetrySchema = z.object({
  source: z.enum(['firestore', 'react', 'window']).default('firestore'),
  operationType: z.string().trim().max(24).optional(),
  path: z.string().trim().max(180).optional(),
  message: z.string().trim().min(1).max(280),
  userId: z.string().trim().max(128).nullable().optional(),
});

export function getFirstZodErrorMessage(error: z.ZodError, fallback = 'البيانات المدخلة غير مكتملة.'): string {
  return error.issues[0]?.message ?? fallback;
}
