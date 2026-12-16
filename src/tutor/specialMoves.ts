import type { GameState, Square } from '../engine/types';
import { squareToAlgebraic as name } from '../engine/board';
import { isPromotionMove } from '../engine/moves';

export type SpecialKind = 'castling' | 'en-passant' | 'promotion';

export interface SpecialMove {
  kind: SpecialKind;
  to: Square; // the destination square to mark on the board
  title: string;
  text: string;
}

// Looks at the legal destinations of the piece on `from` and labels the
// ones that are special moves, with a teaching note for each.
// It does not re-check any rules: `targets` already contains only legal moves.
export function describeSpecialMoves(
  state: GameState,
  from: Square,
  targets: Square[]
): SpecialMove[] {
  const piece = state.board[from.row][from.col];
  if (!piece) return [];

  const notes: SpecialMove[] = [];
  let promotionNoted = false;

  for (const to of targets) {
    // Castling: the king moves two columns.
    if (piece.type === 'king' && Math.abs(to.col - from.col) === 2) {
      const kingSide = to.col > from.col;
      const rookFrom = { row: from.row, col: kingSide ? 7 : 0 };
      const rookTo = { row: from.row, col: kingSide ? 5 : 3 };
      notes.push({
        kind: 'castling',
        to,
        title: `Castling ${kingSide ? 'king side' : 'queen side'} is available`,
        text: `Move your king to ${name(to)}. The rook on ${name(rookFrom)} then jumps over the king and lands on ${name(rookTo)}. It is the only move where two pieces move at once, and it usually tucks your king into a safer spot. You can castle only once per game, and only if neither piece has moved.`,
      });
    }
    // En passant: a pawn moves diagonally onto an EMPTY square.
    else if (
      piece.type === 'pawn' &&
      from.col !== to.col &&
      state.board[to.row][to.col] === null
    ) {
      const captured = { row: from.row, col: to.col };
      notes.push({
        kind: 'en-passant',
        to,
        title: 'En passant capture is available',
        text: `The enemy pawn on ${name(captured)} just moved two squares and landed beside your pawn. You may capture it as if it had moved only one square: move to ${name(to)} and the enemy pawn is removed. This is possible only right now. If you play a different move first, the chance is gone.`,
      });
    }
    // Promotion: a pawn reaching the last row. One note is enough.
    else if (isPromotionMove(state, from, to) && !promotionNoted) {
      promotionNoted = true;
      notes.push({
        kind: 'promotion',
        to,
        title: 'Promotion',
        text: 'When your pawn reaches the far end of the board it must turn into a queen, rook, bishop or knight of your choice. Most players choose a queen, the strongest piece.',
      });
    }
  }
  return notes;
}