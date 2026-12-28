/**
 * نقطة تشغيل التطبيق الرئيسية
 * الوظيفة: نقطة الإقلاع الأولى للتطبيق وربطه بعنصر الصفحة.
 */
import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';
import {triggerBrowserModuleReload} from './utils/core/moduleRecovery';

registerSW({immediate: true});

if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  const hadController = Boolean(navigator.serviceWorker.controller);
  let reloadedForSw = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController && !reloadedForSw) {
      reloadedForSw = true;
      window.location.reload();
    }
  });
}

if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', (event) => {
    if (triggerBrowserModuleReload()) {
      event.preventDefault();
    }
  });
}

createRoot(document.getElementById('root')!).render(<App />);
