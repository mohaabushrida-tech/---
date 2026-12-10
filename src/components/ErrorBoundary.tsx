import { Component, type ErrorInfo, type ReactNode } from 'react';
import {
  isDynamicImportError,
  triggerBrowserModuleReload,
} from '../utils/moduleRecovery';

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
        <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-[#E2E8F0] rounded-2xl p-8 text-center">
            <h1 className="text-2xl font-bold text-[#0F172A] mb-3">
              تنبيه تقني في منصة الاتحاد
            </h1>
            <p className="text-sm text-[#475569] leading-relaxed mb-6">
              {friendlyMessage}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 rounded-xl bg-[#0F172A] text-white text-sm font-medium hover:bg-[#1E293B] transition-colors"
            >
              إعادة تحميل المنصة
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
