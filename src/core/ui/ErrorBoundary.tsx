/**
 * الأساس المشترك · عناصر الواجهة المشتركة
 * أبرز الصادرات: ErrorBoundary
 */
import { Component, type ErrorInfo, type ReactNode } from 'react';
import { reportClientError } from '../../utils/core/clientTelemetry';
import {
  isDynamicImportError,
  triggerBrowserModuleReload,
} from '../../utils/core/moduleRecovery';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'حدث خطأ غير متوقع في المنصة.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    if (isDynamicImportError(error) && triggerBrowserModuleReload()) {
      return;
    }
    const path = typeof window !== 'undefined' ? window.location.pathname : '/';
    void reportClientError('react', error, {
      operationType: 'render',
      path,
    });
    console.error('ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let friendlyMessage = this.state.errorMessage;
      if (isDynamicImportError(this.state.errorMessage)) {
        friendlyMessage =
          'تم تحديث ملفات المنصة أو تعذر تحميل أحد الأقسام مؤقتاً. يرجى الضغط على إعادة التحميل لفتح القسم بنسخته المحدّثة.';
      } else {
        try {
          const parsed = JSON.parse(this.state.errorMessage) as { error?: string };
          if (parsed?.error) {
            friendlyMessage = `تعذر إتمام العملية في قاعدة البيانات: ${parsed.error}`;
          }
        } catch {
          // Use plain message
        }
      }

      return (
        <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#07111F] text-[#0F172A] dark:text-[#F1F5F9] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white dark:bg-[#0E1C2F] border border-[#E2E8F0] dark:border-[#203959] rounded-2xl p-8 text-center">
            <h1 className="text-2xl font-bold text-[#0F172A] dark:text-[#F1F5F9] mb-3">
              تنبيه تقني في منصة الاتحاد
            </h1>
            <p className="text-sm text-[#475569] dark:text-[#CBD5E1] leading-relaxed mb-6">
              {friendlyMessage}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#0F172A] dark:bg-[#0284C7] text-white text-sm font-medium hover:bg-[#1E293B] dark:hover:bg-[#0369A1] transition-colors"
              >
                إعادة تحميل المنصة
              </button>
              <button
                type="button"
                onClick={() => window.location.assign('/')}
                className="min-h-[44px] px-5 py-2.5 rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#102238] text-[#0F172A] dark:text-[#F1F5F9] text-sm font-medium hover:bg-[#F8FAFC] dark:hover:bg-[#162C46] transition-colors"
              >
                العودة للرئيسية
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
