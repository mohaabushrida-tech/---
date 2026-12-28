# خدمات البيانات والاتصال (`src/core/services/`)

يجمع كل دوال **الاتصال بقاعدة البيانات (Firestore) والتخزين والاشتراكات الحية** مفصولة عن واجهات العرض.

## الخدمات الرئيسية (`services/`)

| الملف | الوظيفة |
|---|---|
| `itsuService.ts` | نقطة التجميع الرئيسية لتصدير خدمات البوابة. |
| `firebaseUtils.ts` · `serviceHelpers.ts` | أدوات مساعدة مشتركة لعمليات Firestore والتنظيف. |
| `storageService.ts` | رفع وحذف الملفات والصور في Firebase Storage. |
| `subscriptionsService.ts` | الاشتراكات الحية (`onSnapshot`) لجلب التحديثات الفورية. |
| `membershipService.ts` · `authGovernanceService.ts` | طلبات العضوية، البطاقات، الأدوار، وحوكمة الحسابات. |
| `initiativesService.ts` | المبادرات والدورات وطلبات المشاركين والحضور. |
| `supportService.ts` · `facultyInquiryService.ts` | الشكاوى السرية وطلبات بوابة هيئة التدريس. |
| `operationsService.ts` | عمليات إدارية وتشغيلية مجمّعة. |

## خدمات المجالات التخصصية (`services/domain/`)

| الملف | الوظيفة |
|---|---|
| `eventsService.ts` | الفعاليات وتأكيد الحضور والانتظار والتقييم. |
| `tasksService.ts` | المهام وتسليم المخرجات واعتماد الإنجاز. |
| `committeesService.ts` · `committeeWorkspaceService.ts` | اللجان وتنظيم أعضائها وأذوناتهم اليومية. |
| `studiosService.ts` | سجلات أدوات اللجان وطلبات التعاون بين اللجان. |
| `newsMediaService.ts` | الأخبار الرسمية ومعرض الصور والتغطيات. |
| `governanceFinanceService.ts` | الميزانية وسجل التدقيق الإداري والقرارات. |
| `portalSettingsService.ts` | إعدادات البوابة والصفحة الرئيسية. |
| `directNotificationHelper.ts` | إرسال الإشعارات الفورية المستهدفة للمستخدمين. |
| `evaluationSeedService.ts` | توليد/تنظيف بيانات التجربة عند الحاجة. |
