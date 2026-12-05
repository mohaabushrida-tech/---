import {
  ArrowLeft,
  BadgeCheck,
  BookOpen,
  CalendarCheck2,
  CheckCircle2,
  Clock3,
  FileText,
  IdCard,
  Lock,
  MessageSquareLock,
  QrCode,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import type { NavSection } from '../types/itsu';

export type EmptyIllustrationVariant =
  | 'news'
  | 'events'
  | 'initiatives'
  | 'media'
  | 'directory'
  | 'default';

export function EmptyStateIllustration({
  variant = 'default',
}: {
  variant?: EmptyIllustrationVariant;
}) {
  if (variant === 'news') {
    return (
      <svg
        viewBox="0 0 160 96"
        className="w-40 h-24 mx-auto"
        fill="none"
        aria-hidden="true"
      >
        <rect x="20" y="16" width="120" height="68" rx="12" fill="#F8FAFC" stroke="#E2E8F0" strokeWidth="1.5" />
        <rect x="30" y="26" width="52" height="32" rx="6" fill="#E0F2FE" stroke="#7DD3FC" strokeWidth="1.5" />
        <path d="M38 50L48 39L56 46L63 41L74 50" stroke="#0284C7" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="44" cy="34" r="3" fill="#0284C7" />
        <rect x="90" y="28" width="40" height="6" rx="3" fill="#0F172A" />
        <rect x="90" y="40" width="32" height="4" rx="2" fill="#94A3B8" />
        <rect x="90" y="49" width="36" height="4" rx="2" fill="#CBD5E1" />
        <rect x="30" y="66" width="100" height="8" rx="4" fill="#F1F5F9" />
        <circle cx="136" cy="20" r="10" fill="#047857" />
        <path d="M132 20.5L134.8 23.2L140.5 17.5" stroke="#FFFFFF" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  if (variant === 'events') {
    return (
      <svg
        viewBox="0 0 160 96"
        className="w-40 h-24 mx-auto"
        fill="none"
        aria-hidden="true"
      >
        <rect x="28" y="18" width="104" height="64" rx="12" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
        <path d="M28 34C28 25.1634 35.1634 18 44 18H116C124.837 18 132 25.1634 132 34V38H28V34Z" fill="#0F172A" />
        <rect x="52" y="10" width="6" height="14" rx="3" fill="#0284C7" />
        <rect x="102" y="10" width="6" height="14" rx="3" fill="#0284C7" />
        <rect x="42" y="48" width="16" height="12" rx="3" fill="#F1F5F9" />
        <rect x="64" y="48" width="16" height="12" rx="3" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.25" />
        <rect x="86" y="48" width="16" height="12" rx="3" fill="#F1F5F9" />
        <rect x="108" y="48" width="12" height="12" rx="3" fill="#F1F5F9" />
        <rect x="42" y="65" width="38" height="6" rx="3" fill="#CBD5E1" />
        <circle cx="122" cy="70" r="11" fill="#ECFDF5" stroke="#10B981" strokeWidth="1.5" />
        <path d="M118 70L121 73L126.5 67.5" stroke="#047857" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  if (variant === 'initiatives') {
    return (
      <svg
        viewBox="0 0 160 96"
        className="w-40 h-24 mx-auto"
        fill="none"
        aria-hidden="true"
      >
        <rect x="22" y="20" width="116" height="62" rx="12" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.5" />
        <rect x="34" y="32" width="36" height="38" rx="8" fill="#E0F2FE" stroke="#7DD3FC" strokeWidth="1.5" />
        <circle cx="52" cy="45" r="7" fill="#0284C7" />
        <path d="M41 62C42.5 56.5 46.8 54 52 54C57.2 54 61.5 56.5 63 62" stroke="#0284C7" strokeWidth="1.75" strokeLinecap="round" />
        <rect x="80" y="34" width="44" height="6" rx="3" fill="#0F172A" />
        <rect x="80" y="46" width="36" height="5" rx="2.5" fill="#94A3B8" />
        <rect x="80" y="58" width="28" height="10" rx="5" fill="#ECFDF5" stroke="#10B981" strokeWidth="1.25" />
      </svg>
    );
  }

  if (variant === 'media') {
    return (
      <svg
        viewBox="0 0 160 96"
        className="w-40 h-24 mx-auto"
        fill="none"
        aria-hidden="true"
      >
        <rect x="24" y="22" width="84" height="56" rx="10" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.5" />
        <path d="M34 66L54 46L68 58L80 48L98 66" stroke="#0284C7" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="48" cy="38" r="5" fill="#BAE6FD" stroke="#0284C7" strokeWidth="1.5" />
        <rect x="92" y="16" width="44" height="44" rx="10" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.5" />
        <circle cx="114" cy="38" r="11" fill="#F0F9FF" stroke="#0284C7" strokeWidth="1.75" />
        <circle cx="114" cy="38" r="4" fill="#0284C7" />
      </svg>
    );
  }

  if (variant === 'directory') {
    return (
      <svg
        viewBox="0 0 160 96"
        className="w-40 h-24 mx-auto"
        fill="none"
        aria-hidden="true"
      >
        <rect x="18" y="26" width="52" height="50" rx="10" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.5" />
        <rect x="90" y="26" width="52" height="50" rx="10" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.5" />
        <rect x="52" y="16" width="56" height="64" rx="12" fill="#FFFFFF" stroke="#0284C7" strokeWidth="1.75" />
        <circle cx="80" cy="38" r="9" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.5" />
        <rect x="64" y="54" width="32" height="5" rx="2.5" fill="#0F172A" />
        <rect x="68" y="64" width="24" height="4" rx="2" fill="#94A3B8" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 160 96"
      className="w-40 h-24 mx-auto"
      fill="none"
      aria-hidden="true"
    >
      <rect x="26" y="18" width="108" height="62" rx="12" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.5" />
      <rect x="40" y="30" width="80" height="8" rx="4" fill="#0F172A" />
      <rect x="40" y="45" width="56" height="6" rx="3" fill="#94A3B8" />
      <rect x="40" y="57" width="40" height="12" rx="6" fill="#E0F2FE" stroke="#7DD3FC" strokeWidth="1.25" />
      <circle cx="114" cy="60" r="10" fill="#ECFDF5" stroke="#10B981" strokeWidth="1.5" />
    </svg>
  );
}

/**
 * Compact 3-path overview strip explaining how any student can use the portal at a glance.
 */
export function PortalPathsStrip({
  onNavigate,
  onRequireAuth,
  isSignedIn,
}: {
  onNavigate: (section: NavSection) => void;
  onRequireAuth: () => void;
  isSignedIn: boolean;
}) {
  const paths = [
    {
      step: '1',
      title: 'زائر أو طالب بالكلية',
      subtitle: 'الأخبار والفعاليات والشكاوى السرية متاحة فوراً بدون تسجيل دخول.',
      ctaLabel: 'تصفح الأخبار',
      icon: BookOpen,
      toneClass: 'bg-[#F0F9FF] text-[#0369A1] border-[#BAE6FD]',
      onClick: () => onNavigate('news'),
    },
    {
      step: '2',
      title: 'مشارك في دورة أو مبادرة',
      subtitle: 'سجّل باسمك ورقم القيد فقط (بدون كلمة مرور) واحصل على بطاقة مشارك.',
      ctaLabel: 'افتح المبادرات',
      icon: IdCard,
      toneClass: 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]',
      onClick: () => onNavigate('initiatives'),
    },
    {
      step: '3',
      title: 'عضو في اتحاد الطلبة',
      subtitle: 'قدّم على العضوية أو سجّل دخولك للوصول للبطاقة الرقمية واللجان.',
      ctaLabel: isSignedIn ? 'ملف العضوية' : 'دخول الأعضاء',
      icon: UserCheck,
      toneClass: 'bg-[#F1F5F9] text-[#0F172A] border-[#CBD5E1]',
      onClick: () => (isSignedIn ? onNavigate('membership') : onRequireAuth()),
    },
  ];

  return (
    <section
      aria-label="دليل استخدام البوابة في 3 مسارات"
      className="bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#F0F9FF] border border-[#BAE6FD] text-[#0284C7] flex items-center justify-center shrink-0">
            <BadgeCheck className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-base sm:text-lg font-bold text-[#0F172A]">
              كيف تستخدم البوابة حسب حاجتك؟
            </h2>
            <p className="text-xs text-[#475569]">
              اختر المسار المناسب لك مباشرة في خطوة واحدة
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {paths.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.step}
              type="button"
              onClick={item.onClick}
              className="group text-right bg-[#F8FAFC] hover:bg-white border border-[#E2E8F0] hover:border-[#0284C7] rounded-xl p-4 flex flex-col justify-between gap-3 transition-colors"
            >
              <div className="flex items-start gap-3">
                <div
                  className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${item.toneClass}`}
                >
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="min-w-0 space-y-1">
                  <div className="text-[11px] font-mono-tabular font-bold text-[#64748B]">
                    المسار 0{item.step}
                  </div>
                  <div className="font-display text-sm font-bold text-[#0F172A]">
                    {item.title}
                  </div>
                  <p className="text-xs text-[#475569] leading-relaxed">{item.subtitle}</p>
                </div>
              </div>
              <div className="pt-2 border-t border-[#E2E8F0] flex items-center justify-between text-xs font-semibold text-[#0369A1]">
                <span>{item.ctaLabel}</span>
                <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5" aria-hidden="true" />
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

/**
 * 3-step illustrated strip for Initiatives: Pick course -> Enter Student ID -> Get Pass & Alerts.
 */
export function InitiativesFlowIllustration() {
  const steps = [
    {
      num: '1',
      title: 'اختر الدورة أو المبادرة',
      desc: 'استعرض المواعيد والمقاعد المتاحة واختر النشاط المناسب.',
      icon: BookOpen,
      tone: 'bg-[#F0F9FF] text-[#0369A1] border-[#BAE6FD]',
    },
    {
      num: '2',
      title: 'سجّل برقم القيد فقط',
      desc: 'لا يتطلب كلمة مرور؛ يكفي اسمك ورقم القيد ورقم الهاتف.',
      icon: IdCard,
      tone: 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]',
    },
    {
      num: '3',
      title: 'بطاقة مشارك + تنبيهات',
      desc: 'احصل على بطاقة QR وتنبيهات المواعيد الخاصة بالدورة.',
      icon: CalendarCheck2,
      tone: 'bg-[#F1F5F9] text-[#0F172A] border-[#CBD5E1]',
    },
  ];

  return (
    <div
      aria-label="خطوات المشاركة في المبادرات والدورات"
      className="bg-white border border-[#E2E8F0] rounded-xl p-4 sm:p-5 grid grid-cols-1 md:grid-cols-3 gap-4 items-center"
    >
      {steps.map((step) => {
        const Icon = step.icon;
        return (
          <div key={step.num} className="flex items-start gap-3">
            <div
              className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${step.tone}`}
            >
              <Icon className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="space-y-0.5">
              <div className="flex items-center gap-1.5">
                <span className="font-mono-tabular text-[11px] font-bold text-[#0369A1]">
                  {step.num}.
                </span>
                <span className="font-display text-xs sm:text-sm font-bold text-[#0F172A]">
                  {step.title}
                </span>
              </div>
              <p className="text-xs text-[#475569] leading-relaxed">{step.desc}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/**
 * 3-step Membership visual diagram with crisp mini card illustration.
 */
export function MembershipJourneyIllustration() {
  const steps = [
    {
      num: '1',
      title: 'استمارة الانتساب',
      desc: 'أدخل بياناتك الأكاديمية واختر اللجنة المفضلة.',
      icon: FileText,
      tone: 'bg-[#F0F9FF] text-[#0369A1] border-[#BAE6FD]',
    },
    {
      num: '2',
      title: 'مراجعة واعتماد اللجنة',
      desc: 'يُراجع الطلب من الأمانة وتُفعّل العضوية.',
      icon: Clock3,
      tone: 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]',
    },
    {
      num: '3',
      title: 'رفع الصورة وإصدار البطاقة',
      desc: 'أضف صورتك الرسمية لطباعة بطاقة ITSU بالباركود.',
      icon: CheckCircle2,
      tone: 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]',
    },
  ];

  return (
    <div
      aria-label="مراحل الانضمام لاتحاد الطلبة"
      className="bg-white border border-[#E2E8F0] rounded-xl p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center"
    >
      <div className="lg:col-span-9 grid grid-cols-1 sm:grid-cols-3 gap-4">
        {steps.map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.num} className="flex items-start gap-3">
              <div
                className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${s.tone}`}
              >
                <Icon className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="space-y-0.5">
                <div className="font-display text-xs sm:text-sm font-bold text-[#0F172A]">
                  {s.num}. {s.title}
                </div>
                <p className="text-xs text-[#475569] leading-relaxed">{s.desc}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Mini Illustrated Card Preview */}
      <div className="lg:col-span-3 hidden sm:flex items-center justify-center lg:border-r lg:border-[#E2E8F0] lg:pr-4">
        <svg viewBox="0 0 156 90" className="w-36 h-20" fill="none" aria-hidden="true">
          <rect x="4" y="4" width="148" height="82" rx="10" fill="#0F172A" />
          <rect x="14" y="14" width="38" height="8" rx="3" fill="#0284C7" />
          <rect x="114" y="14" width="28" height="32" rx="5" fill="#1E293B" stroke="#38BDF8" strokeWidth="1.25" />
          <circle cx="128" cy="26" r="5" fill="#7DD3FC" />
          <path d="M120 40C121.5 35.5 124.5 34 128 34C131.5 34 134.5 35.5 136 40" stroke="#7DD3FC" strokeWidth="1.4" strokeLinecap="round" />
          <rect x="14" y="34" width="64" height="6" rx="3" fill="#F8FAFC" />
          <rect x="14" y="46" width="44" height="5" rx="2.5" fill="#94A3B8" />
          <rect x="14" y="60" width="20" height="16" rx="3" fill="#FFFFFF" />
          <rect x="42" y="65" width="48" height="5" rx="2.5" fill="#10B981" />
        </svg>
      </div>
    </div>
  );
}

/**
 * Illustrated confidentiality diagram explaining how anonymous complaints & receipt tracking work.
 */
export function SupportPrivacyIllustration() {
  return (
    <div
      aria-label="آلية الخصوصية ومتابعة الشكوى"
      className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs"
    >
      <div className="flex items-start gap-2.5">
        <div className="w-8 h-8 rounded-lg bg-white border border-[#BAE6FD] text-[#0284C7] flex items-center justify-center shrink-0">
          <Lock className="w-4 h-4" aria-hidden="true" />
        </div>
        <div>
          <div className="font-bold text-[#0F172A]">1. إرسال سري</div>
          <div className="text-[#475569]">بدون إجبار على كتابة الاسم</div>
        </div>
      </div>

      <div className="flex items-start gap-2.5">
        <div className="w-8 h-8 rounded-lg bg-white border border-[#A7F3D0] text-[#047857] flex items-center justify-center shrink-0">
          <Users className="w-4 h-4" aria-hidden="true" />
        </div>
        <div>
          <div className="font-bold text-[#0F172A]">2. توجيه مباشر</div>
          <div className="text-[#475569]">لوحدة شؤون الطلاب أو الطالبات</div>
        </div>
      </div>

      <div className="flex items-start gap-2.5">
        <div className="w-8 h-8 rounded-lg bg-white border border-[#CBD5E1] text-[#0F172A] flex items-center justify-center shrink-0">
          <MessageSquareLock className="w-4 h-4" aria-hidden="true" />
        </div>
        <div>
          <div className="font-bold text-[#0F172A]">3. متابعة بالإيصال</div>
          <div className="text-[#475569]">رقم مرجع ورمز أمان للمحادثة</div>
        </div>
      </div>
    </div>
  );
}

/**
 * Visual guide for scanning / verifying ITSU cards in UnionGuideSection.
 */
export function QrVerificationIllustration() {
  return (
    <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 flex items-center gap-4">
      <div className="w-16 h-16 rounded-xl bg-white border border-[#BAE6FD] flex items-center justify-center shrink-0 text-[#0284C7] relative">
        <QrCode className="w-9 h-9" aria-hidden="true" />
      </div>
      <div className="space-y-1 text-xs">
        <div className="font-bold text-[#0F172A] flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-[#047857]" aria-hidden="true" />
          <span>أين تجد رمز التحقق؟</span>
        </div>
        <p className="text-[#475569] leading-relaxed">
          يظهر رقم البطاقة (<span className="font-mono-tabular text-[#0F172A]">ITSU-2026-XXXX</span>) ومربع الـ QR أسفل البطاقة الرقمية أو المطبوعة. امسحه بالكاميرا أو اكتبه للتحقق فوراً.
        </p>
      </div>
    </div>
  );
}
