import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { DEFAULT_SCHEME, normalizeColorScheme } from './game/themes';

// Apply saved color scheme before first render to avoid theme flash
try {
  const rawPrefs = window.localStorage.getItem('game2048_prefs_v1');
  if (rawPrefs) {
    const parsed = JSON.parse(rawPrefs) as { colorScheme?: unknown; darkMode?: boolean };
    document.documentElement.setAttribute(
      'data-theme',
      normalizeColorScheme(parsed.colorScheme, parsed.darkMode)
    );
  } else {
    const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
    document.documentElement.setAttribute('data-theme', prefersDark ? 'classic-dark' : DEFAULT_SCHEME);
  }
} catch {
  document.documentElement.setAttribute('data-theme', DEFAULT_SCHEME);
}

const isAndroidWebView =
  typeof window !== 'undefined' &&
  ('AndroidBridge' in window || navigator.userAgent.includes('; wv)'));

if ('serviceWorker' in navigator) {
  if (isAndroidWebView) {
    window.addEventListener('load', async () => {
      try {
        const hadController = Boolean(navigator.serviceWorker.controller);
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
        if ('caches' in window) {
          const keys = await caches.keys();
          await Promise.all(keys.map((k) => caches.delete(k)));
        }
        if (hadController) {
          window.location.reload();
        }
      } catch {
        // Ignore cleanup errors
      }
    });
  } else if (import.meta.env.PROD) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
    });
  }
}

createRoot(document.getElementById('root')!).render(<App />);
