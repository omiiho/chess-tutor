import type { Color, GameState, Piece, PieceType } from './types';
import {
  algebraicToSquare,
  createInitialState,
  squareToAlgebraic,
} from './board';
import { getMovesFrom } from './moves';

// A game with no pieces at all, so a test can place only what it needs.
export function emptyState(turn: Color = 'white'): GameState {
  return {
    ...createInitialState(),
    board: Array.from({ length: 8 }, () => Array<Piece | null>(8).fill(null)),
    turn,
  };
}

// place(state, 'e4', 'knight', 'white') puts a white knight on e4.
export function place(
  state: GameState,
  square: string,
  type: PieceType,
  color: Color
): void {
  const sq = algebraicToSquare(square);
  state.board[sq.row][sq.col] = { type, color };
}

// Where can the piece on this square go? Returned as sorted names like ['e5', 'f6'].
export function targetsOf(state: GameState, square: string): string[] {
  return getMovesFrom(state, algebraicToSquare(square))
    .map((sq) => squareToAlgebraic(sq))
    .sort();
}