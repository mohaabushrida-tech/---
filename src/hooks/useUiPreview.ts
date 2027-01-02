/**
 * خطاطيف الواجهة المشتركة · مختبر معاينة أنماط العرض المؤقت
 * أبرز الصادرات: UiPreviewProvider، useUiPreview
 */
import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  UI_PREVIEW_STORAGE_KEY,
  resolveInitialUiPreviewStyle,
  type UiPreviewStyle,
} from '../utils/portal/uiPreview';

interface UiPreviewContextValue {
  previewStyle: UiPreviewStyle;
  setPreviewStyle: (style: UiPreviewStyle) => void;
}

const UiPreviewContext = createContext<UiPreviewContextValue>({
  previewStyle: 'current',
  setPreviewStyle: () => {},
});

function readInitialStyle(): UiPreviewStyle {
  if (typeof window === 'undefined') return 'current';
  let stored: string | null = null;
  try {
    stored = window.localStorage.getItem(UI_PREVIEW_STORAGE_KEY);
  } catch {
    stored = null;
  }
  return resolveInitialUiPreviewStyle(window.location.search, stored);
}

export function UiPreviewProvider({ children }: { children: ReactNode }) {
  const [previewStyle, setPreviewStyleState] = useState<UiPreviewStyle>(readInitialStyle);

  const setPreviewStyle = useCallback((style: UiPreviewStyle) => {
    setPreviewStyleState(style);
    if (typeof window === 'undefined') return;
    try {
      if (style === 'current') {
        window.localStorage.removeItem(UI_PREVIEW_STORAGE_KEY);
      } else {
        window.localStorage.setItem(UI_PREVIEW_STORAGE_KEY, style);
      }
    } catch {
      // ignore storage quota/privacy restrictions
    }
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (previewStyle === 'current') {
      document.documentElement.removeAttribute('data-ui-preview');
    } else {
      document.documentElement.setAttribute('data-ui-preview', previewStyle);
    }
  }, [previewStyle]);

  const value = useMemo<UiPreviewContextValue>(
    () => ({ previewStyle, setPreviewStyle }),
    [previewStyle, setPreviewStyle]
  );

  return createElement(UiPreviewContext.Provider, { value }, children);
}

export function useUiPreview(): UiPreviewContextValue {
  return useContext(UiPreviewContext);
}
