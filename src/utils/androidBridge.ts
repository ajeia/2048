interface Game2048AndroidBridge {
  vibrate?: (ms: number) => void;
  setSystemBars?: (hexColor: string, lightIcons: boolean) => void;
}

function getBridge(): Game2048AndroidBridge | null {
  if (typeof window === 'undefined') return null;
  const bridge = (window as unknown as { AndroidBridge?: Game2048AndroidBridge }).AndroidBridge;
  return bridge ?? null;
}

export function isAndroidApk(): boolean {
  return getBridge() !== null;
}

export function triggerHaptic(ms = 14): void {
  const bridge = getBridge();
  if (bridge?.vibrate) {
    try {
      bridge.vibrate(ms);
      return;
    } catch {
      // ignore
    }
  }
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(ms);
    } catch {
      // ignore
    }
  }
}

export function syncSystemBars(hexColor: string, isLight: boolean): void {
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) {
    themeMeta.setAttribute('content', hexColor);
  }
  const bridge = getBridge();
  if (bridge?.setSystemBars) {
    try {
      bridge.setSystemBars(hexColor, isLight);
    } catch {
      // ignore
    }
  }
}
