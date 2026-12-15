import type { GameState } from './types';
import { applyMove } from './game';
import { getAllMoves } from './moves';

// Counts every possible sequence of legal moves to the given depth.
export function perft(state: GameState, depth: number): number {
  if (depth === 0) return 1;
  const moves = getAllMoves(state);
  if (depth === 1) return moves.length;

  let total = 0;
  for (const move of moves) {
    total += perft(applyMove(state, move), depth - 1);
  }
  return total;
}