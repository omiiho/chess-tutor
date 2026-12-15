import type { GameState, PieceType } from './types';
import { squareToAlgebraic } from './board';

// ---------- 50-move rule ----------

// halfmoveClock counts moves since the last pawn move or capture.
// 100 half-moves = 50 moves by each side.
export const FIFTY_MOVE_LIMIT = 100;

export function isFiftyMoveDraw(state: GameState): boolean {
  return state.halfmoveClock >= FIFTY_MOVE_LIMIT;
}

// ---------- Insufficient material ----------

// True when neither side can ever deliver checkmate:
//   king vs king
//   king and one knight vs king
//   king and any number of bishops, ALL on the same color of square
export function isInsufficientMaterial(state: GameState): boolean {
  const others: { type: PieceType; squareColor: number }[] = [];

  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const piece = state.board[row][col];
      if (piece && piece.type !== 'king') {
        // (row + col) % 2 tells us whether the square is light or dark.
        others.push({ type: piece.type, squareColor: (row + col) % 2 });
      }
    }
  }

  if (others.length === 0) return true;
  if (others.length === 1) {
    return others[0].type === 'bishop' || others[0].type === 'knight';
  }

  const allBishops = others.every((p) => p.type === 'bishop');
  return allBishops && others.every((p) => p.squareColor === others[0].squareColor);
}

// ---------- Threefold repetition ----------

const PIECE_LETTERS: Record<PieceType, string> = {
  pawn: 'p',
  knight: 'n',
  bishop: 'b',
  rook: 'r',
  queen: 'q',
  king: 'k',
};

// The en passant square only matters if the side to move could really
// capture there. Otherwise two identical-looking positions would be
// counted as different just because a pawn had moved two squares.
function enPassantKey(state: GameState): string {
  const target = state.enPassantTarget;
  if (target === null) return '-';

  // A capturing pawn stands diagonally "behind" the target square.
  const pawnRow = target.row + (state.turn === 'white' ? 1 : -1);
  const canCapture = [-1, 1].some((dCol) => {
    const col = target.col + dCol;
    if (pawnRow < 0 || pawnRow > 7 || col < 0 || col > 7) return false;
    const piece = state.board[pawnRow][col];
    return piece !== null && piece.type === 'pawn' && piece.color === state.turn;
  });

  return canCapture ? squareToAlgebraic(target) : '-';
}

// A text "fingerprint" of a position. Two positions with the same key count
// as repeats. The move counters are deliberately left out.
export function positionKey(state: GameState): string {
  const pieces = state.board
    .map((row) =>
      row
        .map((piece) => {
          if (piece === null) return '.';
          const letter = PIECE_LETTERS[piece.type];
          return piece.color === 'white' ? letter.toUpperCase() : letter;
        })
        .join('')
    )
    .join('/');

  const { castling } = state;
  const rights =
    (castling.whiteKingSide ? 'K' : '') +
    (castling.whiteQueenSide ? 'Q' : '') +
    (castling.blackKingSide ? 'k' : '') +
    (castling.blackQueenSide ? 'q' : '');

  return `${pieces} ${state.turn} ${rights === '' ? '-' : rights} ${enPassantKey(state)}`;
}

// `positions` is every position so far, in order, INCLUDING the current one
// as the last entry. A draw happens when the current position has occurred
// at least three times.
export function isThreefoldRepetition(positions: GameState[]): boolean {
  if (positions.length === 0) return false;
  const current = positionKey(positions[positions.length - 1]);
  return positions.filter((p) => positionKey(p) === current).length >= 3;
}