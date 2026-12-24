import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useBackLayer } from '../utils/backNavigation';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showManualGuide, setShowManualGuide] = useState(false);

  useBackLayer(showManualGuide, () => setShowManualGuide(false));

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-text)] text-sm font-semibold whitespace-nowrap active:scale-[0.98] transition-transform cursor-pointer"
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>Установить на телефон</span>
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowManualGuide(true)}
        className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--surface)] hover:bg-[var(--surface-hover)] text-[var(--text)] text-sm font-medium whitespace-nowrap active:scale-[0.98] transition-transform cursor-pointer"
      >
        <Smartphone className="w-4 h-4 text-[var(--accent)] shrink-0" />
        <span>Как установить на телефон</span>
      </button>

      {showManualGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[var(--scrim)] p-0 sm:p-4"
          onClick={() => setShowManualGuide(false)}
        >
          <div
            className="animate-overlay-fade w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl bg-[var(--modal-bg)] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4">
              <h3 className="font-display text-lg font-bold text-[var(--text)]">
                {isIOS ? 'Установка на iPhone' : 'Установка на Android'}
              </h3>
              <button
                type="button"
                onClick={() => setShowManualGuide(false)}
                className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--surface)] cursor-pointer"
                aria-label="Закрыть"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-4 space-y-2.5 text-sm text-[var(--text-muted)] leading-relaxed">
                <li>1. Откройте сайт в браузере Safari.</li>
                <li>2. Нажмите кнопку «Поделиться» внизу экрана.</li>
                <li>3. Выберите «На экран „Домой“» — игра появится как отдельное приложение и будет работать без интернета.</li>
              </ol>
            ) : (
              <ol className="mt-4 space-y-2.5 text-sm text-[var(--text-muted)] leading-relaxed">
                <li>1. Откройте игру в Chrome на Android.</li>
                <li>2. Нажмите меню (три точки) в правом верхнем углу.</li>
                <li>3. Выберите «Установить приложение» или «Добавить на гл. экран» — оно установится и будет работать офлайн.</li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowManualGuide(false)}
              className="mt-6 w-full min-h-[44px] rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-text)] text-sm font-semibold transition-colors cursor-pointer"
            >
              Понятно
            </button>
          </div>
        </div>
      )}
    </>
  );
};
