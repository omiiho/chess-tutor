import type { GameState } from './types';
import { isInCheck } from './attacks';
import { getAllMoves } from './moves';
import {
  isFiftyMoveDraw,
  isInsufficientMaterial,
  isThreefoldRepetition,
} from './draws';

export type GameStatus =
  | 'playing'
  | 'check'
  | 'checkmate'
  | 'stalemate'
  | 'insufficient-material'
  | 'fifty-move'
  | 'repetition';

// `positions` is every position played so far, including the current one
// as the last entry. If you leave it out, no repetition is possible.
//
// The order matters. Checkmate and stalemate come first, so a mate on the
// 100th half-move is still a mate and not a 50-move draw.
export function getStatus(
  state: GameState,
  positions: GameState[] = [state]
): GameStatus {
  const inCheck = isInCheck(state.board, state.turn);
  const hasMoves = getAllMoves(state).length > 0;

  if (!hasMoves) return inCheck ? 'checkmate' : 'stalemate';
  if (isInsufficientMaterial(state)) return 'insufficient-material';
  if (isFiftyMoveDraw(state)) return 'fifty-move';
  if (isThreefoldRepetition(positions)) return 'repetition';
  return inCheck ? 'check' : 'playing';
}

// Every status except these two means the game is finished.
export function isGameOver(status: GameStatus): boolean {
  return status !== 'playing' && status !== 'check';
}