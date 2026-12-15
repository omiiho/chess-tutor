import type { GameState } from './types';
import { isInCheck } from './attacks';
import { getAllMoves } from './moves';

export type GameStatus = 'playing' | 'check' | 'checkmate' | 'stalemate';

// The whole rule fits in four cases:
//   has legal moves, king safe     -> playing
//   has legal moves, king attacked -> check
//   no legal moves,  king attacked -> checkmate
//   no legal moves,  king safe     -> stalemate (a draw)
export function getStatus(state: GameState): GameStatus {
  const inCheck = isInCheck(state.board, state.turn);
  const hasMoves = getAllMoves(state).length > 0;

  if (hasMoves) return inCheck ? 'check' : 'playing';
  return inCheck ? 'checkmate' : 'stalemate';
}