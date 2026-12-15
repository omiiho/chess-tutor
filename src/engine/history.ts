import type { GameState, Move } from './types';
import { createInitialState } from './board';
import { applyMove } from './game';
import { toSan } from './notation';

// One entry per position. `state` is the position AFTER the move, and `san`
// is how that move is written. The first entry is the starting position,
// which has no move, so its `san` is empty.
export interface HistoryEntry {
  state: GameState;
  san: string;
}

export function newHistory(start: GameState = createInitialState()): HistoryEntry[] {
  return [{ state: start, san: '' }];
}

export function currentState(history: HistoryEntry[]): GameState {
  return history[history.length - 1].state;
}

// Returns a NEW history with the move added. The old one is not changed.
export function playMove(history: HistoryEntry[], move: Move): HistoryEntry[] {
  const state = currentState(history);
  return [...history, { state: applyMove(state, move), san: toSan(state, move) }];
}