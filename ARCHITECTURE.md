# المرجع المعماري ومعايير الهندسة — بوابة اتحاد طلبة كلية تقنية المعلومات (ITSU)

هذا المستند هو المرجع المعماري والتشغيلي المعتمد لضمان اتساق الصلاحيات، وحماية الخصوصية، وجودة التطوير المستقبلي للمنصة.

---

## 1. البنية العامة (Architecture Boundaries)

- **الواجهة الأمامية (`src/`)**: تطبيق React + TypeScript + Tailwind CSS يعمل مع Vite و`vite-plugin-pwa`.
  - `src/App.tsx`: المنسق الرئيسي للتنقل، المزامنة مع رابط المتصفح (`Deep Linking`)، عنوان الصفحة الديناميكي، وحالة المستخدم.
  - `src/hooks/usePortalAuth.ts` و`src/hooks/usePortalSubscriptions.ts`: مزامنة المصادقة، تحميل الأدوار، واشتراكات Firestore المقيّدة حسب الدور.
  - `src/components/`: مكونات مقسمة بالتحميل الكسول (`lazyWithRetry`) ومغلفة بـ `ErrorBoundary`.
  - `src/utils/`: منطق نقي قابل للاختبار المستقل عبر `npm test` (مثل `rbac.ts`, `cardVerification.ts`, `rosterVerification.ts`, `archiveExport.ts`, `serverSecurity.ts`, `clientTelemetry.ts`).
- **الخادم الوسطي (`server.ts` و`src/server/createApiApp.ts`)**:
  - يفرض ترويسات الأمان (`CSP`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`).
  - نقاط الواجهة البرمجية الوحيدة تحت `/api/*`:
    - `GET /api/health`: فحص جاهزية الخادم، تهيئة Firebase، App Check، ومزود البريد (بدون كشف أي مفاتيح سرية).
    - `POST /api/notifications/membership-status-email`: محمي برمز Firebase ID Token + تحقق صارم من صلاحية `membership_approvals` أو `super_admin` + تقييد معدل الطلبات (`SlidingWindowRateLimiter`).
    - `POST /api/logs/client-error`: استقبال تقارير أخطاء التشغيل بعد تنقية المحارف والتحكم (`sanitizeLogValue`) وتقييد المعدل.

---

## 2. مصفوفة الأدوار والصلاحيات (RBAC)

- **`super_admin`**: رئاسة الاتحاد والإدارة العليا (حوكمة صمام الأمان، اعتماد العضويات، الجاهزية التشغيلية، الأرشيف، وإدارة الأدوار).
- **`executive`**: المكتب التنفيذي (اعتماد العضويات ما لم يُقيد، إدارة اللجان والفعاليات والمهام والميزانية والتدقيق).
- **`committee_head` / `committee_deputy`**: رؤساء ونواب اللجان (إدارة مهام وأنشطة وفعاليات ومبادرات لجنتهم ومراجعة طلباتها).
- **`council_member`**: أعضاء مجلس الاتحاد واللجان (تنفيذ المهام، استخدام الصلاحيات المؤقتة الممنوحة على مستوى المهمة مثل `event_attendance_qr` أو `certificates_issue`).
- **`student`**: طالب مسجل (العضوية الرقمية، طلبات التعديل وبدل الفاقد، المبادرات، الفعاليات، الشكاوى السرية).

---

## 3. سياسة الخصوصية الافتراضية (Privacy-by-Default)

1. **عزل البيانات الحساسة (PII Isolation)**:
   - لا تُعرض حقول `email` أو `phone` أو `studentId` في القوائم العامة (`member_directory`, `card_verifications`, `certificate_verifications`) أو التصدير الأرشيفي (`archiveExport.ts`).
2. **مطابقة كشف المسجل محلياً (`rosterVerification.ts`)**:
   - تتم قراءة ملفات CSV وقوائم أرقام القيد داخل متصفح المسؤول فقط ولا تُخزن في Firestore ولا تُرسل إلى الخادم.
3. **تنقية السجلات (`clientTelemetry.ts` / `serverSecurity.ts`)**:
   - يُجرَّد أي نص مُسجل من محارف التحكم (`\r`, `\n`, control chars) لمنع حقن السجلات.
4. **صلاحية التوجيه المباشر والروابط (`cardVerification.ts`)**:
   - تعتمد الروابط على معرفات موثقة فقط (`?section=`, `?tab=`, `?verify=`, `?eventId=`, `?initiativeId=`, `?postId=`) دون أي بيانات شخصية في الرابط.

---

## 4. بوابة الجودة والرحلات الحرجة قبل أي نشر

يجب تشغيل الأمر الموحد واجتيازه بالكامل قبل أي اعتماد أو نشر:

```bash
npm run verify
```

وينفذ بالترتيب: `tsc --noEmit` ← `eslint firestore.rules` ← `npm test` ← `vite build`.

**الرحلات الحرجة الأربع التي يجب اختبارها في المتصفح (سطح المكتب والجوال `390×844`):**
1. دخول الزائر والطالب على الجوال دون أي فيض أفقي (`0px`) وتوافر الخدمات الرئيسية.
2. التحقق المباشر من بطاقة أو شهادة عبر الرابط `?verify=...` أو قسم التحقق.
3. التقديم في مبادرة أو فعالية واستخدام روابط المشاركة وتحديث سجل المتصفح.
4. فحص جاهزية الخادم (`/api/health`) وسلامة استجابة العمل دون إنترنت مع أذونات الإدارة.
