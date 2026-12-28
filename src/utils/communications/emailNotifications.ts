/**
 * المنطق المساعد · الإشعارات والتواصل والدعم
 * أبرز الصادرات: MembershipEmailDecision، MembershipEmailInput، MembershipEmailPayload، sanitizeEmailHeaderValue، escapeHtml
 */
export type MembershipEmailDecision = 'active' | 'rejected';

export interface MembershipEmailInput {
  recipientEmail: string;
  recipientName: string;
  studentId: string;
  status: MembershipEmailDecision;
  cardNumber?: string;
  rejectionReason?: string;
}

export interface MembershipEmailPayload {
  to: string;
  subject: string;
  text: string;
  html: string;
}

export function sanitizeEmailHeaderValue(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function validateMembershipEmailInput(
  input: Partial<MembershipEmailInput>
): string | null {
  const email = sanitizeEmailHeaderValue(input.recipientEmail ?? '');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 160) {
    return 'عنوان البريد الإلكتروني للمستلم غير صالح.';
  }
  const name = sanitizeEmailHeaderValue(input.recipientName ?? '');
  if (name.length < 2 || name.length > 120) {
    return 'اسم الطالب المستلم غير مكتمل.';
  }
  const studentId = sanitizeEmailHeaderValue(input.studentId ?? '');
  if (studentId.length < 2 || studentId.length > 36) {
    return 'رقم القيد غير مكتمل.';
  }
  if (input.status !== 'active' && input.status !== 'rejected') {
    return 'حالة القرار البريدي يجب أن تكون نشط أو مرفوض فقط.';
  }
  if ((input.rejectionReason ?? '').length > 400) {
    return 'سبب الرفض يتجاوز الحد الأقصى المسموح به.';
  }
  return null;
}

export function buildMembershipStatusEmailPayload(
  input: MembershipEmailInput
): MembershipEmailPayload {
  const to = sanitizeEmailHeaderValue(input.recipientEmail);
  const name = sanitizeEmailHeaderValue(input.recipientName);
  const studentId = sanitizeEmailHeaderValue(input.studentId);
  const cardNumber = sanitizeEmailHeaderValue(input.cardNumber ?? '');
  const rejectionReason = sanitizeEmailHeaderValue(input.rejectionReason ?? '');

  if (input.status === 'active') {
    const subject = 'اتحاد طلبة كلية تقنية المعلومات | قبول وتفعيل طلب العضوية';
    const cardLine = cardNumber
      ? `رقم البطاقة الرقمية الصادر: ${cardNumber}`
      : 'تم تفعيل بطاقتك الرقمية في البوابة.';
    const text = [
      `السلام عليكم ورحمة الله وبركاته، الطالب/ة ${name}،`,
      '',
      'يسرّ اتحاد طلبة كلية تقنية المعلومات (ITSU) إبلاغكم بقبول وتفعيل طلب عضويتكم بنجاح.',
      `رقم القيد: ${studentId}`,
      cardLine,
      '',
      'يمكنكم الآن تسجيل الدخول إلى بوابة الاتحاد لرفع صورتكم الشخصية لمرة واحدة واستعراض بطاقتكم الرقمية والمشاركة في الفعاليات والمبادرات.',
      '',
      'مع تحيات الأمانة العامة — اتحاد طلبة كلية تقنية المعلومات (ITSU)',
    ].join('\n');

    const safeName = escapeHtml(name);
    const safeStudentId = escapeHtml(studentId);
    const safeCardNumber = escapeHtml(cardNumber || 'مفعّلة في البوابة');
    const html = `<!doctype html>
<html lang="ar" dir="rtl">
<body style="margin:0;padding:24px;background:#F8FAFC;font-family:Tahoma,Arial,sans-serif;color:#0F172A;direction:rtl;text-align:right;">
  <div style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid #E2E8F0;border-radius:12px;overflow:hidden;">
    <div style="background:#0F172A;color:#FFFFFF;padding:20px 24px;">
      <div style="font-size:12px;color:#7DD3FC;margin-bottom:4px;">اتحاد طلبة كلية تقنية المعلومات · ITSU</div>
      <div style="font-size:18px;font-weight:700;">إشعار قبول وتفعيل العضوية</div>
    </div>
    <div style="padding:24px;font-size:14px;line-height:1.8;">
      <p style="margin:0 0 12px;">السلام عليكم ورحمة الله وبركاته، <strong>${safeName}</strong>،</p>
      <p style="margin:0 0 16px;">يسرّنا إبلاغكم باعتماد وقبول طلب عضويتكم في اتحاد طلبة كلية تقنية المعلومات وتفعيل حسابكم رسمياً.</p>
      <div style="background:#ECFDF5;border:1px solid #A7F3D0;border-radius:8px;padding:14px 16px;margin-bottom:16px;">
        <div><strong>حالة العضوية:</strong> نشط ومعتمد</div>
        <div><strong>رقم القيد:</strong> <span dir="ltr">${safeStudentId}</span></div>
        <div><strong>رقم البطاقة الرقمية:</strong> <span dir="ltr">${safeCardNumber}</span></div>
      </div>
      <p style="margin:0 0 16px;color:#475569;font-size:13px;">يمكنكم الآن الدخول إلى البوابة لرفع صورتكم الشخصية لإصدار البطاقة الرقمية والانضمام إلى الأنشطة واللجان الطلابية.</p>
      <div style="border-top:1px solid #E2E8F0;padding-top:12px;font-size:12px;color:#475569;">
        الأمانة العامة — اتحاد طلبة كلية تقنية المعلومات (ITSU)
      </div>
    </div>
  </div>
</body>
</html>`;

    return { to, subject, text, html };
  }

  const subject = 'اتحاد طلبة كلية تقنية المعلومات | تحديث بخصوص طلب العضوية';
  const reasonLine = rejectionReason
    ? `ملاحظة لجنة العضويات: ${rejectionReason}`
    : 'لم تُستوفَ شروط القبول في هذه الدورة ويمكنكم التواصل مع الأمانة العامة للاستفسار.';
  const text = [
    `السلام عليكم ورحمة الله وبركاته، الطالب/ة ${name}،`,
    '',
    'نود إحاطتكم بأنه تم تحديث حالة طلب عضويتكم في اتحاد طلبة كلية تقنية المعلومات (ITSU) إلى: مرفوض.',
    `رقم القيد: ${studentId}`,
    reasonLine,
    '',
    'في حال وجود أي استفسار أو رغبة في المراجعة، يمكنكم استخدام نافذة الشكاوى والدعم في البوابة.',
    '',
    'مع تحيات الأمانة العامة — اتحاد طلبة كلية تقنية المعلومات (ITSU)',
  ].join('\n');

  const safeName = escapeHtml(name);
  const safeStudentId = escapeHtml(studentId);
  const safeReason = escapeHtml(
    rejectionReason ||
      'لم تُستوفَ شروط القبول في هذه الدورة؛ يمكنكم التواصل مع الأمانة العامة عبر نافذة الشكاوى والدعم.'
  );
  const html = `<!doctype html>
<html lang="ar" dir="rtl">
<body style="margin:0;padding:24px;background:#F8FAFC;font-family:Tahoma,Arial,sans-serif;color:#0F172A;direction:rtl;text-align:right;">
  <div style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid #E2E8F0;border-radius:12px;overflow:hidden;">
    <div style="background:#0F172A;color:#FFFFFF;padding:20px 24px;">
      <div style="font-size:12px;color:#7DD3FC;margin-bottom:4px;">اتحاد طلبة كلية تقنية المعلومات · ITSU</div>
      <div style="font-size:18px;font-weight:700;">تحديث حالة طلب العضوية</div>
    </div>
    <div style="padding:24px;font-size:14px;line-height:1.8;">
      <p style="margin:0 0 12px;">السلام عليكم ورحمة الله وبركاته، <strong>${safeName}</strong>،</p>
      <p style="margin:0 0 16px;">نود إعلامكم بأنه تمت مراجعة طلب عضويتكم وتحديث حالته إلى <strong>مرفوض</strong>.</p>
      <div style="background:#FEF2F2;border:1px solid #FECACA;border-radius:8px;padding:14px 16px;margin-bottom:16px;">
        <div><strong>رقم القيد:</strong> <span dir="ltr">${safeStudentId}</span></div>
        <div><strong>تفاصيل المراجعة:</strong> ${safeReason}</div>
      </div>
      <p style="margin:0 0 16px;color:#475569;font-size:13px;">يمكنكم التواصل مع الأمانة العامة عبر نافذة الشكاوى والدعم داخل البوابة لأي توضيح إضافي.</p>
      <div style="border-top:1px solid #E2E8F0;padding-top:12px;font-size:12px;color:#475569;">
        الأمانة العامة — اتحاد طلبة كلية تقنية المعلومات (ITSU)
      </div>
    </div>
  </div>
</body>
</html>`;

  return { to, subject, text, html };
}

export function getEmailDeliveryStatusLabel(
  status: 'pending' | 'sent' | 'queued_no_smtp' | 'failed'
): string {
  switch (status) {
    case 'sent':
      return 'تم إرسال البريد الإلكتروني';
    case 'queued_no_smtp':
      return 'مسجل (بانتظار ضبط خادم البريد)';
    case 'failed':
      return 'تعذر إرسال البريد';
    case 'pending':
      return 'جارٍ الإرسال';
  }
}
