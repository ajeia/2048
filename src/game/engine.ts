export type Direction = 'up' | 'down' | 'left' | 'right';

export interface Tile {
  id: number;
  value: number;
  row: number;
  col: number;
  isNew?: boolean;
  isMerged?: boolean;
  isGhost?: boolean;
}

export interface SimpleTile {
  id?: number;
  value: number;
  row: number;
  col: number;
}

export interface HistorySnapshot {
  tiles: SimpleTile[];
  score: number;
  moves: number;
  won: boolean;
  keepPlaying: boolean;
  over: boolean;
}

export interface GameState {
  tiles: Tile[];
  score: number;
  bestScore: number;
  moves: number;
  won: boolean;
  keepPlaying: boolean;
  over: boolean;
  lastScoreGain: number;
  lastMoveSeq: number;
  history: HistorySnapshot[];
  nextId: number;
}

export interface MoveResult {
  nextState: GameState;
  moved: boolean;
  mergedValues: number[];
  scoreGain: number;
  justWon: boolean;
  justOver: boolean;
}

export const BOARD_SIZE = 4;
const MAX_HISTORY = 15;
const STORAGE_KEY = 'game2048_state_v1';

interface PersistedState {
  tiles: SimpleTile[];
  score: number;
  bestScore: number;
  moves: number;
  won: boolean;
  keepPlaying: boolean;
  over: boolean;
  history: HistorySnapshot[];
}

function getEmptyCells(tiles: Array<{ row: number; col: number }>): Array<{ row: number; col: number }> {
  const occupied = new Set(tiles.map((t) => `${t.row},${t.col}`));
  const empty: Array<{ row: number; col: number }> = [];
  for (let row = 0; row < BOARD_SIZE; row += 1) {
    for (let col = 0; col < BOARD_SIZE; col += 1) {
      if (!occupied.has(`${row},${col}`)) {
        empty.push({ row, col });
      }
    }
  }
  return empty;
}

function spawnRandomTile(tiles: Tile[], nextId: number): { tile: Tile | null; nextId: number } {
  const empty = getEmptyCells(tiles);
  if (empty.length === 0) {
    return { tile: null, nextId };
  }
  const chosen = empty[Math.floor(Math.random() * empty.length)];
  const value = Math.random() < 0.9 ? 2 : 4;
  return {
    tile: {
      id: nextId,
      value,
      row: chosen.row,
      col: chosen.col,
      isNew: true,
    },
    nextId: nextId + 1,
  };
}

export function getActiveTiles(tiles: Tile[]): Tile[] {
  return tiles.filter((t) => !t.isGhost);
}

export function getHighestTile(tiles: Tile[]): number {
  let max = 0;
  for (const t of tiles) {
    if (!t.isGhost && t.value > max) {
      max = t.value;
    }
  }
  return max;
}

export function hasAvailableMoves(tiles: Tile[]): boolean {
  const active = getActiveTiles(tiles);
  if (active.length < BOARD_SIZE * BOARD_SIZE) {
    return true;
  }
  const grid: number[][] = Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(0));
  for (const t of active) {
    grid[t.row][t.col] = t.value;
  }
  for (let r = 0; r < BOARD_SIZE; r += 1) {
    for (let c = 0; c < BOARD_SIZE; c += 1) {
      const val = grid[r][c];
      if (r + 1 < BOARD_SIZE && grid[r + 1][c] === val) return true;
      if (c + 1 < BOARD_SIZE && grid[r][c + 1] === val) return true;
    }
  }
  return false;
}

function toSimpleTiles(tiles: Tile[]): SimpleTile[] {
  return getActiveTiles(tiles).map(({ id, value, row, col }) => ({ id, value, row, col }));
}

export function createNewGame(bestScore = 0): GameState {
  let nextId = 1;
  const tiles: Tile[] = [];
  const first = spawnRandomTile(tiles, nextId);
  nextId = first.nextId;
  if (first.tile) tiles.push(first.tile);
  const second = spawnRandomTile(tiles, nextId);
  nextId = second.nextId;
  if (second.tile) tiles.push(second.tile);

  return {
    tiles,
    score: 0,
    bestScore,
    moves: 0,
    won: false,
    keepPlaying: false,
    over: false,
    lastScoreGain: 0,
    lastMoveSeq: 0,
    history: [],
    nextId,
  };
}

export function loadSavedGame(): GameState {
  if (typeof window === 'undefined') {
    return createNewGame(0);
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createNewGame(0);
    }
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const bestScore = typeof parsed.bestScore === 'number' && parsed.bestScore >= 0 ? parsed.bestScore : 0;
    if (!Array.isArray(parsed.tiles) || parsed.tiles.length === 0) {
      return createNewGame(bestScore);
    }

    let maxSeenId = 0;
    const validTiles: Tile[] = [];
    for (const item of parsed.tiles) {
      if (
        item &&
        typeof item.value === 'number' &&
        item.value >= 2 &&
        typeof item.row === 'number' &&
        item.row >= 0 &&
        item.row < BOARD_SIZE &&
        typeof item.col === 'number' &&
        item.col >= 0 &&
        item.col < BOARD_SIZE
      ) {
        const id = typeof item.id === 'number' && item.id > 0 ? item.id : maxSeenId + 1;
        if (id > maxSeenId) maxSeenId = id;
        validTiles.push({
          id,
          value: item.value,
          row: item.row,
          col: item.col,
        });
      }
    }
    if (validTiles.length === 0) {
      return createNewGame(bestScore);
    }

    const history = Array.isArray(parsed.history) ? parsed.history.slice(-MAX_HISTORY) : [];
    for (const snap of history) {
      if (Array.isArray(snap.tiles)) {
        for (const t of snap.tiles) {
          if (typeof t.id === 'number' && t.id > maxSeenId) {
            maxSeenId = t.id;
          }
        }
      }
    }

    const score = typeof parsed.score === 'number' ? parsed.score : 0;
    const over = !hasAvailableMoves(validTiles);
    return {
      tiles: validTiles,
      score,
      bestScore: Math.max(bestScore, score),
      moves: typeof parsed.moves === 'number' ? parsed.moves : 0,
      won: Boolean(parsed.won),
      keepPlaying: Boolean(parsed.keepPlaying),
      over,
      lastScoreGain: 0,
      lastMoveSeq: 0,
      history,
      nextId: maxSeenId + 1,
    };
  } catch {
    return createNewGame(0);
  }
}

export function saveGame(state: GameState): void {
  if (typeof window === 'undefined') return;
  try {
    const payload: PersistedState = {
      tiles: toSimpleTiles(state.tiles),
      score: state.score,
      bestScore: state.bestScore,
      moves: state.moves,
      won: state.won,
      keepPlaying: state.keepPlaying,
      over: state.over,
      history: state.history.slice(-MAX_HISTORY),
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors
  }
}

export function applyMove(state: GameState, direction: Direction): MoveResult {
  if (state.over || (state.won && !state.keepPlaying)) {
    return {
      nextState: state,
      moved: false,
      mergedValues: [],
      scoreGain: 0,
      justWon: false,
      justOver: false,
    };
  }

  const active = getActiveTiles(state.tiles);
  const grid: Array<Array<Tile | null>> = Array.from({ length: BOARD_SIZE }, () =>
    Array<Tile | null>(BOARD_SIZE).fill(null)
  );
  for (const t of active) {
    grid[t.row][t.col] = t;
  }

  let nextId = state.nextId;
  let scoreGain = 0;
  let moved = false;
  const mergedValues: number[] = [];
  const nextTiles: Tile[] = [];

  const isHorizontal = direction === 'left' || direction === 'right';
  const isReverse = direction === 'right' || direction === 'down';

  for (let outer = 0; outer < BOARD_SIZE; outer += 1) {
    const line: Tile[] = [];
    for (let inner = 0; inner < BOARD_SIZE; inner += 1) {
      const idx = isReverse ? BOARD_SIZE - 1 - inner : inner;
      const r = isHorizontal ? outer : idx;
      const c = isHorizontal ? idx : outer;
      const tile = grid[r][c];
      if (tile) {
        line.push(tile);
      }
    }

    let targetInner = 0;
    let i = 0;
    while (i < line.length) {
      const destIdx = isReverse ? BOARD_SIZE - 1 - targetInner : targetInner;
      const destRow = isHorizontal ? outer : destIdx;
      const destCol = isHorizontal ? destIdx : outer;

      const current = line[i];
      const next = line[i + 1];

      if (next && next.value === current.value) {
        const mergedValue = current.value * 2;
        scoreGain += mergedValue;
        mergedValues.push(mergedValue);
        moved = true;

        nextTiles.push({
          id: current.id,
          value: current.value,
          row: destRow,
          col: destCol,
          isGhost: true,
        });
        nextTiles.push({
          id: next.id,
          value: next.value,
          row: destRow,
          col: destCol,
          isGhost: true,
        });
        nextTiles.push({
          id: nextId++,
          value: mergedValue,
          row: destRow,
          col: destCol,
          isMerged: true,
        });

        i += 2;
      } else {
        if (current.row !== destRow || current.col !== destCol) {
          moved = true;
        }
        nextTiles.push({
          id: current.id,
          value: current.value,
          row: destRow,
          col: destCol,
        });
        i += 1;
      }
      targetInner += 1;
    }
  }

  if (!moved) {
    return {
      nextState: state,
      moved: false,
      mergedValues: [],
      scoreGain: 0,
      justWon: false,
      justOver: false,
    };
  }

  const snapshot: HistorySnapshot = {
    tiles: toSimpleTiles(active),
    score: state.score,
    moves: state.moves,
    won: state.won,
    keepPlaying: state.keepPlaying,
    over: state.over,
  };

  const spawned = spawnRandomTile(
    nextTiles.filter((t) => !t.isGhost),
    nextId
  );
  nextId = spawned.nextId;
  if (spawned.tile) {
    nextTiles.push(spawned.tile);
  }

  const newScore = state.score + scoreGain;
  const newBestScore = Math.max(state.bestScore, newScore);
  const reached2048 = !state.won && mergedValues.some((v) => v >= 2048);
  const newWon = state.won || reached2048;
  const newOver = !hasAvailableMoves(nextTiles);

  const nextState: GameState = {
    tiles: nextTiles,
    score: newScore,
    bestScore: newBestScore,
    moves: state.moves + 1,
    won: newWon,
    keepPlaying: state.keepPlaying,
    over: newOver,
    lastScoreGain: scoreGain,
    lastMoveSeq: state.lastMoveSeq + 1,
    history: [...state.history, snapshot].slice(-MAX_HISTORY),
    nextId,
  };

  return {
    nextState,
    moved: true,
    mergedValues,
    scoreGain,
    justWon: reached2048,
    justOver: newOver && !state.over,
  };
}

export function undoMove(state: GameState): GameState {
  if (state.history.length === 0) {
    return state;
  }
  const previous = state.history[state.history.length - 1];
  let nextId = state.nextId;
  const usedIds = new Set<number>();

  // Preserve original tile IDs so tiles smoothly slide back instead of blinking
  const restoredTiles: Tile[] = previous.tiles.map((t) => {
    let id = typeof t.id === 'number' && t.id > 0 && !usedIds.has(t.id) ? t.id : nextId++;
    if (id >= nextId) nextId = id + 1;
    usedIds.add(id);
    return {
      id,
      value: t.value,
      row: t.row,
      col: t.col,
    };
  });

  return {
    tiles: restoredTiles,
    score: previous.score,
    bestScore: state.bestScore,
    moves: previous.moves,
    won: previous.won,
    keepPlaying: previous.keepPlaying,
    over: previous.over,
    lastScoreGain: 0,
    lastMoveSeq: state.lastMoveSeq + 1,
    history: state.history.slice(0, -1),
    nextId,
  };
}
