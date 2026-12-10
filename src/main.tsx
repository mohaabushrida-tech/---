import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';
import {triggerBrowserModuleReload} from './utils/moduleRecovery';

registerSW({immediate: true});

if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', (event) => {
    if (triggerBrowserModuleReload()) {
      event.preventDefault();
    }
  });
}

createRoot(document.getElementById('root')!).render(<App />);
