import React from 'react';
import { Check, X } from 'lucide-react';
import { COLOR_SCHEMES, type ColorSchemeId } from '../game/themes';
import { useBackLayer } from '../utils/backNavigation';

interface ThemeModalProps {
  open: boolean;
  activeScheme: ColorSchemeId;
  onSelect: (scheme: ColorSchemeId) => void;
  onClose: () => void;
}

export const ThemeModal: React.FC<ThemeModalProps> = ({
  open,
  activeScheme,
  onSelect,
  onClose,
}) => {
  useBackLayer(open, onClose);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[var(--scrim)] p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="animate-overlay-fade w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-[var(--modal-bg)] p-5 sm:p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-lg font-bold text-[var(--text)]">
            Цветовая схема
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--surface)] cursor-pointer"
            aria-label="Закрыть"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5">
          {COLOR_SCHEMES.map((scheme) => {
            const selected = scheme.id === activeScheme;
            return (
              <button
                key={scheme.id}
                type="button"
                onClick={() => onSelect(scheme.id)}
                className={`relative w-full flex flex-col gap-2.5 p-3 rounded-xl text-left transition-colors cursor-pointer ${
                  selected
                    ? 'bg-[var(--surface-hover)] ring-2 ring-[var(--accent)]'
                    : 'bg-[var(--surface)] hover:bg-[var(--surface-hover)]'
                }`}
                aria-pressed={selected}
              >
                {/* Miniature horizontal tile ramp inside real theme canvas & board */}
                <div
                  className="w-full rounded-lg p-1.5 flex items-center gap-1"
                  style={{ backgroundColor: scheme.bgHex }}
                  aria-hidden="true"
                >
                  <div
                    className="w-full rounded-md p-1 grid grid-cols-4 gap-1"
                    style={{ backgroundColor: scheme.boardHex }}
                  >
                    {scheme.previewTiles.map((color, idx) => (
                      <span
                        key={idx}
                        className="aspect-square rounded-[4px]"
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 w-full">
                  <span className="min-w-0">
                    <span className="block text-[13px] font-semibold leading-tight text-[var(--text)] truncate">
                      {scheme.name}
                    </span>
                    <span className="block text-[11px] leading-tight text-[var(--text-muted)] truncate mt-0.5">
                      {scheme.subtitle}
                    </span>
                  </span>

                  {selected && (
                    <Check
                      className="w-4 h-4 shrink-0 text-[var(--accent)]"
                      aria-hidden="true"
                    />
                  )}
                </div>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full min-h-[44px] rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-text)] text-sm font-semibold transition-colors cursor-pointer"
        >
          Готово
        </button>
      </div>
    </div>
  );
};
