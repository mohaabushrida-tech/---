/**
 * خطاطيف الواجهة المشتركة (React Hooks)
 * أبرز الصادرات: MotionPreferenceValue، MotionPreferenceProvider، useMotionPreference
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

const STORAGE_KEY = 'itsu_lite_motion_mode';

function detectLowEndDevice(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  try {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return true;
    }
    const nav = navigator as Navigator & {
      deviceMemory?: number;
      connection?: { saveData?: boolean; effectiveType?: string };
    };
    if (typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 2) {
      return true;
    }
    if (typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency <= 2) {
      return true;
    }
    if (nav.connection?.saveData) {
      return true;
    }
    if (nav.connection?.effectiveType === '2g' || nav.connection?.effectiveType === 'slow-2g') {
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

function readStoredManualLite(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export interface MotionPreferenceValue {
  /** True when animations/3D should gracefully settle into crisp static luxury */
  isLiteMode: boolean;
  /** True when the user manually enabled light motion mode */
  isManualLite: boolean;
  /** True when OS reduced-motion or low-end device/save-data was detected */
  isLowEndDevice: boolean;
  /** Toggle manual light motion mode (persisted in localStorage) */
  toggleLiteMode: () => void;
}

const MotionPreferenceContext = createContext<MotionPreferenceValue>({
  isLiteMode: false,
  isManualLite: false,
  isLowEndDevice: false,
  toggleLiteMode: () => {},
});

export function MotionPreferenceProvider({ children }: { children: ReactNode }) {
  const [isManualLite, setIsManualLite] = useState<boolean>(() => readStoredManualLite());
  const [isLowEndDevice, setIsLowEndDevice] = useState<boolean>(() => detectLowEndDevice());

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setIsLowEndDevice(detectLowEndDevice());
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);

  const isLiteMode = isManualLite || isLowEndDevice;

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.dataset.motion = isLiteMode ? 'lite' : 'rich';
  }, [isLiteMode]);

  const toggleLiteMode = useCallback(() => {
    setIsManualLite((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(STORAGE_KEY, next ? '1' : '0');
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const value = useMemo<MotionPreferenceValue>(
    () => ({ isLiteMode, isManualLite, isLowEndDevice, toggleLiteMode }),
    [isLiteMode, isManualLite, isLowEndDevice, toggleLiteMode]
  );

  return createElement(MotionPreferenceContext.Provider, { value }, children);
}

export function useMotionPreference(): MotionPreferenceValue {
  return useContext(MotionPreferenceContext);
}
