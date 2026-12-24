import React, { memo, useMemo, useRef } from 'react';
import { BOARD_SIZE, type Direction, type Tile } from '../game/engine';
import { getTileFontSizeClasses, getTileThemeStyle } from '../game/tileStyles';

interface GameBoardProps {
  tiles: Tile[];
  onMove: (direction: Direction) => void;
}

const SWIPE_THRESHOLD = 20;
const FAST_FLICK_THRESHOLD = 12;
const FAST_FLICK_MS = 170;
const CELL_INDICES = Array.from({ length: BOARD_SIZE * BOARD_SIZE }, (_, idx) => idx);

export const GameBoard: React.FC<GameBoardProps> = memo(({ tiles, onMove }) => {
  const pointerStartRef = useRef<{
    id: number;
    x: number;
    y: number;
    time: number;
  } | null>(null);
  const swipeHandledRef = useRef(false);

  const cellMap = useMemo(() => {
    const map = new Map<number, Tile>();
    for (const tile of tiles) {
      if (!tile.isGhost) {
        map.set(tile.row * BOARD_SIZE + tile.col, tile);
      }
    }
    return map;
  }, [tiles]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    pointerStartRef.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      time: performance.now(),
    };
    swipeHandledRef.current = false;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = pointerStartRef.current;
    if (!start || start.id !== e.pointerId || swipeHandledRef.current) return;

    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);
    const elapsed = performance.now() - start.time;
    const threshold = elapsed <= FAST_FLICK_MS ? FAST_FLICK_THRESHOLD : SWIPE_THRESHOLD;

    if (Math.max(absX, absY) < threshold) return;

    swipeHandledRef.current = true;
    const direction: Direction =
      absX > absY ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
    onMove(direction);
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = pointerStartRef.current;
    if (start && start.id === e.pointerId && !swipeHandledRef.current) {
      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      const absX = Math.abs(dx);
      const absY = Math.abs(dy);
      const elapsed = performance.now() - start.time;
      if (elapsed <= FAST_FLICK_MS && Math.max(absX, absY) >= FAST_FLICK_THRESHOLD) {
        const direction: Direction =
          absX > absY ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
        onMove(direction);
      }
    }
    pointerStartRef.current = null;
    swipeHandledRef.current = false;
  };

  return (
    <div
      className="relative w-full aspect-square rounded-[18px] bg-[var(--board)] p-[var(--tile-gap)] touch-none select-none"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      aria-label="Игровое поле 2048"
      role="region"
    >
      <div className="grid grid-cols-4 grid-rows-4 gap-[var(--tile-gap)] w-full h-full">
        {CELL_INDICES.map((index) => {
          const tile = cellMap.get(index);
          if (!tile) {
            return (
              <div
                key={index}
                className="rounded-[10px] sm:rounded-[11px] bg-[var(--cell)]"
              />
            );
          }

          const animClass = tile.isMerged
            ? 'animate-tile-merge'
            : tile.isNew
              ? 'animate-tile-appear'
              : '';

          return (
            <div
              key={index}
              className="rounded-[10px] sm:rounded-[11px] bg-[var(--cell)]"
            >
              <div
                key={tile.id}
                style={getTileThemeStyle(tile.value)}
                className={`tile-surface w-full h-full rounded-[10px] sm:rounded-[11px] flex items-center justify-center font-display font-extrabold tabular-nums tracking-tight leading-none ${getTileFontSizeClasses(tile.value)} ${animClass}`}
              >
                {tile.value}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
});

GameBoard.displayName = 'GameBoard';
