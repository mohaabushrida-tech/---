/**
 * بوابة الطلبة العامة · العضوية والبطاقة الرقمية
 * أبرز الصادرات: MemberOnboardingModal
 */
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, CheckSquare, IdCard, Users, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useAccessibleDialog } from '../../hooks/useAccessibleDialog';
import type { NavSection } from '../../types/itsu';
import { MEMBER_ONBOARDING_STEPS } from '../../utils/management/memberOnboarding';

interface MemberOnboardingModalProps {
  open: boolean;
  userName?: string | null;
  visibleSections: NavSection[];
  onClose: (markCompleted: boolean) => void;
  onNavigate: (section: NavSection) => void;
}

function getStepIcon(stepId: (typeof MEMBER_ONBOARDING_STEPS)[number]['id']) {
  switch (stepId) {
    case 'tasks':
      return CheckSquare;
    case 'committee':
      return Users;
    case 'card_resources':
      return IdCard;
  }
}

export function MemberOnboardingModal({
  open,
  userName,
  visibleSections,
  onClose,
  onNavigate,
}: MemberOnboardingModalProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    if (open) {
      setStepIndex(0);
    }
  }, [open]);

  useAccessibleDialog(open, dialogRef, () => onClose(true));

  if (!open) return null;

  const step = MEMBER_ONBOARDING_STEPS[stepIndex] ?? MEMBER_ONBOARDING_STEPS[0];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === MEMBER_ONBOARDING_STEPS.length - 1;
  const StepIcon = getStepIcon(step.id);

  const canOpenTarget = visibleSections.includes(step.targetSection);
  const canOpenSecondary =
    Boolean(step.secondarySection) &&
    visibleSections.includes(step.secondarySection as NavSection);

  const handleJump = (section: NavSection) => {
    onClose(true);
    onNavigate(section);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose(true);
        }
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="member-onboarding-title"
        dir="rtl"
        className="w-full max-w-lg rounded-2xl border border-[#CBD5E1] dark:border-[#244166] bg-white dark:bg-[#0E1C2F] shadow-2xl overflow-hidden text-right"
      >
        <div className="px-5 py-4 border-b border-[#E2E8F0] dark:border-[#203959] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[11px] font-semibold text-[#0284C7] dark:text-[#38BDF8]">
              جولة تعريفية اختيارية · خطوة {step.stepNumber} من {MEMBER_ONBOARDING_STEPS.length}
            </div>
            <h2
              id="member-onboarding-title"
              className="font-display text-base font-extrabold text-[#0F172A] dark:text-[#F1F5F9] truncate"
            >
              {userName?.trim() ? `مرحباً ${userName.trim()}، دليلك السريع` : 'مرحباً بك في بوابة الأعضاء'}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onClose(true)}
            aria-label="إغلاق الجولة التعريفية"
            className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center rounded-lg border border-[#CBD5E1] dark:border-[#334155] text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F1F5F9] dark:hover:bg-[#162B45] shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          <div className="flex items-center gap-2" aria-label="تقدم خطوات الجولة">
            {MEMBER_ONBOARDING_STEPS.map((item, idx) => {
              const active = idx === stepIndex;
              const passed = idx < stepIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setStepIndex(idx)}
                  aria-label={`الانتقال إلى الخطوة ${item.stepNumber}: ${item.title}`}
                  aria-current={active ? 'step' : undefined}
                  className={`flex-1 h-2 rounded-full transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#0284C7] dark:bg-[#38BDF8]'
                      : passed
                        ? 'bg-[#047857] dark:bg-[#34D399]'
                        : 'bg-[#E2E8F0] dark:bg-[#203959]'
                  }`}
                />
              );
            })}
          </div>

          <div className="rounded-xl border border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#0B1728] p-5 space-y-3">
            <div className="w-11 h-11 rounded-xl bg-[#E0F2FE] dark:bg-[#0C2A45] text-[#0284C7] dark:text-[#38BDF8] flex items-center justify-center">
              <StepIcon className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="space-y-1.5">
              <h3 className="font-display text-lg font-extrabold text-[#0F172A] dark:text-[#F1F5F9]">
                {step.title}
              </h3>
              <p className="text-sm text-[#334155] dark:text-[#CBD5E1] leading-relaxed">
                {step.summary}
              </p>
            </div>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8] border-t border-[#E2E8F0] dark:border-[#1E3350] pt-3">
              {step.tip}
            </p>
            {(canOpenTarget || canOpenSecondary) && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {canOpenTarget && (
                  <button
                    type="button"
                    onClick={() => handleJump(step.targetSection)}
                    className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 rounded-lg border border-[#BAE6FD] dark:border-[#1E466C] bg-white dark:bg-[#0E1C2F] text-[#0369A1] dark:text-[#38BDF8] text-xs font-bold hover:bg-[#F0F9FF] dark:hover:bg-[#133254] transition-colors"
                  >
                    <span>{step.actionLabel}</span>
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
                {canOpenSecondary && step.secondarySection && (
                  <button
                    type="button"
                    onClick={() => handleJump(step.secondarySection!)}
                    className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0E1C2F] text-[#334155] dark:text-[#CBD5E1] text-xs font-semibold hover:border-[#0284C7] transition-colors"
                  >
                    <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{step.secondaryLabel}</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-[#E2E8F0] dark:border-[#203959] bg-[#F8FAFC] dark:bg-[#0B1728] flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onClose(true)}
            className="min-h-[40px] px-3 rounded-lg text-xs font-semibold text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white transition-colors"
          >
            تخطي الآن
          </button>

          <div className="flex items-center gap-2">
            {!isFirst && (
              <button
                type="button"
                onClick={() => setStepIndex((prev) => Math.max(0, prev - 1))}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0E1C2F] text-[#0F172A] dark:text-[#F1F5F9] text-xs font-semibold hover:bg-[#F1F5F9] dark:hover:bg-[#162B45]"
              >
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                <span>السابق</span>
              </button>
            )}
            {isLast ? (
              <button
                type="button"
                onClick={() => onClose(true)}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-4 rounded-lg bg-[#047857] hover:bg-[#065F46] text-white text-xs font-bold transition-colors"
              >
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>إنهاء وبدء العمل</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  setStepIndex((prev) => Math.min(MEMBER_ONBOARDING_STEPS.length - 1, prev + 1))
                }
                className="min-h-[40px] inline-flex items-center gap-1.5 px-4 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-bold transition-colors"
              >
                <span>التالي</span>
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
