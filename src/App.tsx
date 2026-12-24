import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Palette,
  RotateCcw,
  Undo2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  applyMove,
  createNewGame,
  getHighestTile,
  loadSavedGame,
  saveGame,
  undoMove,
  type Direction,
  type GameState,
} from './game/engine';
import {
  playGameOverSound,
  playMergeSound,
  playMoveSound,
  playUndoSound,
  playWinSound,
} from './game/sound';
import {
  DEFAULT_SCHEME,
  getSchemeMeta,
  normalizeColorScheme,
  type ColorSchemeId,
} from './game/themes';
import { GameBoard } from './components/GameBoard';
import { PWAInstallButton } from './components/PWAInstallButton';
import { ThemeModal } from './components/ThemeModal';
import { syncSystemBars, triggerHaptic } from './utils/androidBridge';
import { useBackLayer } from './utils/backNavigation';

const PREFS_KEY = 'game2048_prefs_v1';

interface Prefs {
  soundEnabled: boolean;
  colorScheme: ColorSchemeId;
}

function loadPrefs(): Prefs {
  if (typeof window === 'undefined') {
    return { soundEnabled: true, colorScheme: DEFAULT_SCHEME };
  }
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as {
        soundEnabled?: boolean;
        colorScheme?: unknown;
        darkMode?: boolean;
      };
      const colorScheme = normalizeColorScheme(parsed.colorScheme, parsed.darkMode);
      return {
        soundEnabled: parsed.soundEnabled !== false,
        colorScheme,
      };
    }
  } catch {
    // ignore
  }
  const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  return { soundEnabled: true, colorScheme: prefersDark ? 'classic-dark' : DEFAULT_SCHEME };
}

export default function App() {
  const [game, setGame] = useState<GameState>(() => loadSavedGame());
  const [prefs, setPrefs] = useState<Prefs>(() => loadPrefs());
  const [showThemes, setShowThemes] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const gameRef = useRef<GameState>(game);
  const prefsRef = useRef<Prefs>(prefs);
  prefsRef.current = prefs;
  const undoPointerHandledRef = useRef(false);

  const commitGame = useCallback((next: GameState) => {
    gameRef.current = next;
    setGame(next);
    saveGame(next);
  }, []);

  useBackLayer(confirmReset, () => setConfirmReset(false));

  useEffect(() => {
    try {
      window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {
      // ignore
    }
    const meta = getSchemeMeta(prefs.colorScheme);
    document.documentElement.setAttribute('data-theme', meta.id);
    syncSystemBars(meta.bgHex, meta.isLight);
  }, [prefs]);

  const handleMove = useCallback(
    (direction: Direction) => {
      const current = gameRef.current;
      const result = applyMove(current, direction);
      if (!result.moved) return;

      // Strip ghost tiles immediately so board renders clean single-layer state
      const cleanState: GameState = {
        ...result.nextState,
        tiles: result.nextState.tiles.filter((t) => !t.isGhost),
      };
      commitGame(cleanState);

      if (prefsRef.current.soundEnabled) {
        if (result.justWon) {
          playWinSound();
        } else if (result.justOver) {
          playGameOverSound();
        } else if (result.mergedValues.length > 0) {
          playMergeSound(Math.max(...result.mergedValues));
        } else {
          playMoveSound();
        }
      }

      if (result.mergedValues.length > 0) {
        triggerHaptic(result.justWon ? 30 : 12);
      }
    },
    [commitGame]
  );

  const handleUndo = useCallback(() => {
    const current = gameRef.current;
    if (current.history.length === 0) return;

    const next = undoMove(current);
    commitGame(next);

    if (prefsRef.current.soundEnabled) {
      playUndoSound();
    }
    triggerHaptic(10);
  }, [commitGame]);

  const handleUndoPointerDown = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if (gameRef.current.history.length === 0) return;
      undoPointerHandledRef.current = true;
      handleUndo();
    },
    [handleUndo]
  );

  const handleUndoClick = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      if (e.detail !== 0 && undoPointerHandledRef.current) {
        undoPointerHandledRef.current = false;
        return;
      }
      undoPointerHandledRef.current = false;
      handleUndo();
    },
    [handleUndo]
  );

  const startFreshGame = useCallback(() => {
    setConfirmReset(false);
    commitGame(createNewGame(gameRef.current.bestScore));
    triggerHaptic(14);
  }, [commitGame]);

  const handleRestartClick = useCallback(() => {
    if (gameRef.current.score > 0 && !gameRef.current.over) {
      setConfirmReset(true);
    } else {
      startFreshGame();
    }
  }, [startFreshGame]);

  const handleKeepPlaying = useCallback(() => {
    commitGame({ ...gameRef.current, keepPlaying: true });
  }, [commitGame]);

  const handleSelectScheme = useCallback((colorScheme: ColorSchemeId) => {
    setPrefs((prev) => ({ ...prev, colorScheme }));
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showThemes || confirmReset) {
        if (e.key === 'Escape') {
          setShowThemes(false);
          setConfirmReset(false);
        }
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        handleUndo();
        return;
      }

      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
        case 'ц':
        case 'Ц':
          e.preventDefault();
          handleMove('up');
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
        case 'ы':
        case 'Ы':
          e.preventDefault();
          handleMove('down');
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
        case 'ф':
        case 'Ф':
          e.preventDefault();
          handleMove('left');
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
        case 'в':
        case 'В':
          e.preventDefault();
          handleMove('right');
          break;
        case 'z':
        case 'Z':
        case 'я':
        case 'Я':
          e.preventDefault();
          handleUndo();
          break;
        case 'r':
        case 'R':
        case 'к':
        case 'К':
          handleRestartClick();
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleMove, handleRestartClick, handleUndo, showThemes, confirmReset]);

  const highestTile = useMemo(() => getHighestTile(game.tiles), [game.tiles]);
  const canUndo = game.history.length > 0;
  const showVictoryBanner = game.won && !game.keepPlaying;
  const showGameOverBanner = game.over && !showVictoryBanner;

  return (
    <main className="min-h-dvh w-full flex flex-col items-center justify-start sm:justify-center px-5 pt-[clamp(3rem,10vh,5.5rem)] pb-10 sm:py-10">
      <div className="w-full max-w-[460px] flex flex-col gap-5">
        {/* Top row: 2048 title + Sound & Color scheme */}
        <header className="flex items-center justify-between gap-4">
          <h1 className="font-display text-[clamp(2.75rem,12vw,3.5rem)] font-extrabold leading-none tracking-[-0.04em] text-[var(--text)] whitespace-nowrap shrink-0">
            2048
          </h1>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setPrefs((p) => ({ ...p, soundEnabled: !p.soundEnabled }))}
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl bg-[var(--surface)] hover:bg-[var(--surface-hover)] active:bg-[var(--surface-active)] text-[var(--text)] transition-colors cursor-pointer"
              aria-label={prefs.soundEnabled ? 'Выключить звук' : 'Включить звук'}
              title={prefs.soundEnabled ? 'Выключить звук' : 'Включить звук'}
            >
              {prefs.soundEnabled ? (
                <Volume2 className="w-[18px] h-[18px]" />
              ) : (
                <VolumeX className="w-[18px] h-[18px]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowThemes(true)}
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl bg-[var(--surface)] hover:bg-[var(--surface-hover)] active:bg-[var(--surface-active)] text-[var(--text)] transition-colors cursor-pointer"
              aria-label="Цветовая схема"
              title="Цветовая схема"
            >
              <Palette className="w-[18px] h-[18px]" />
            </button>
          </div>
        </header>

        {/* Second row: Score & Best on left, generous Undo & Restart on right */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 shrink-0">
            <div className="min-w-[76px] sm:min-w-[92px] rounded-xl bg-[var(--board)] px-3 py-1.5 text-center">
              <div className="text-[11px] font-semibold tracking-wide text-white/85">
                Счёт
              </div>
              <div className="font-display text-xl sm:text-[22px] font-bold leading-tight text-white tabular-nums">
                {game.score.toLocaleString('ru-RU')}
              </div>
            </div>

            <div className="min-w-[76px] sm:min-w-[92px] rounded-xl bg-[var(--board)] px-3 py-1.5 text-center">
              <div className="text-[11px] font-semibold tracking-wide text-white/85">
                Рекорд
              </div>
              <div className="font-display text-xl sm:text-[22px] font-bold leading-tight text-white tabular-nums">
                {game.bestScore.toLocaleString('ru-RU')}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onPointerDown={handleUndoPointerDown}
              onClick={handleUndoClick}
              disabled={!canUndo}
              className="min-h-[48px] min-w-[56px] px-3 inline-flex items-center justify-center rounded-xl bg-[var(--surface)] hover:bg-[var(--surface-hover)] active:bg-[var(--surface-active)] text-[var(--text)] disabled:opacity-35 transition-colors cursor-pointer disabled:cursor-default"
              aria-label="Отменить ход"
              title="Отменить ход (Z)"
            >
              <Undo2 className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={handleRestartClick}
              className="min-h-[48px] inline-flex items-center justify-center gap-1.5 px-4 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-text)] text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Заново</span>
            </button>
          </div>
        </div>

        {/* Game Board — stays completely visible & still even when game ends */}
        <GameBoard tiles={game.tiles} onMove={handleMove} />

        {/* Non-blocking status banner underneath board so Undo & board remain fully accessible */}
        {showVictoryBanner && (
          <div className="animate-overlay-fade rounded-2xl bg-[var(--surface)] p-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-display text-base font-bold text-[var(--text)]">
                Победа — 2048!
              </p>
              <p className="text-xs text-[var(--text-muted)] tabular-nums">
                Счёт: {game.score.toLocaleString('ru-RU')}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleKeepPlaying}
                className="min-h-[44px] px-4 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-text)] text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer"
              >
                Дальше
              </button>
            </div>
          </div>
        )}

        {showGameOverBanner && (
          <div className="animate-overlay-fade rounded-2xl bg-[var(--surface)] p-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-display text-base font-bold text-[var(--text)]">
                Ходов больше нет
              </p>
              <p className="text-xs text-[var(--text-muted)] tabular-nums">
                Счёт: {game.score.toLocaleString('ru-RU')} · Макс: {highestTile}
              </p>
            </div>
            <button
              type="button"
              onClick={startFreshGame}
              className="min-h-[44px] px-4 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-text)] text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer shrink-0"
            >
              Заново
            </button>
          </div>
        )}

        {/* Install CTA (hidden automatically inside installed PWA / Android APK) */}
        <PWAInstallButton />
      </div>

      {/* Color scheme picker */}
      <ThemeModal
        open={showThemes}
        activeScheme={prefs.colorScheme}
        onSelect={handleSelectScheme}
        onClose={() => setShowThemes(false)}
      />

      {/* Reset confirmation modal */}
      {confirmReset && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[var(--scrim)] p-0 sm:p-4"
          onClick={() => setConfirmReset(false)}
        >
          <div
            className="animate-overlay-fade w-full sm:max-w-xs rounded-t-3xl sm:rounded-2xl bg-[var(--modal-bg)] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-display text-lg font-bold text-[var(--text)]">
              Начать заново?
            </h2>
            <p className="mt-2 text-sm text-[var(--text-muted)]">
              Текущий счёт ({game.score.toLocaleString('ru-RU')}) сбросится, но рекорд сохранится.
            </p>
            <div className="mt-5 flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="flex-1 min-h-[44px] rounded-xl bg-[var(--surface)] hover:bg-[var(--surface-hover)] active:bg-[var(--surface-active)] text-[var(--text)] text-sm font-semibold transition-colors cursor-pointer"
              >
                Отмена
              </button>
              <button
                type="button"
                onClick={startFreshGame}
                className="flex-1 min-h-[44px] rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-text)] text-sm font-semibold transition-colors cursor-pointer"
              >
                Да, заново
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
