import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Capacitor (Android/iOS) içinde çalışırken yerel uygulama düzeltmelerini etkinleştir.
const isNativeApp =
  typeof window !== 'undefined' &&
  Boolean((window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.());

if (isNativeApp) {
  document.documentElement.classList.add('native');
}

if ('serviceWorker' in navigator && import.meta.env.PROD && !isNativeApp) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Service worker registration optional
    });
  });
}

createRoot(document.getElementById('root')!).render(<App />);
