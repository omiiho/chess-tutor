import type { Board, Color, PieceType, Square } from './types';
import { isInside } from './board';
import {
  ALL_DIRECTIONS,
  BISHOP_DIRECTIONS,
  KNIGHT_JUMPS,
  ROOK_DIRECTIONS,
} from './directions';
import type { Direction } from './directions';

// Is there a piece of this color and type one "step" from the square,
// for any of the given offsets? Used for knights and kings.
function stepAttacker(
  board: Board,
  square: Square,
  by: Color,
  type: PieceType,
  offsets: Direction[]
): boolean {
  return offsets.some(([dRow, dCol]) => {
    const target = { row: square.row + dRow, col: square.col + dCol };
    if (!isInside(target)) return false;
    const piece = board[target.row][target.col];
    return piece !== null && piece.color === by && piece.type === type;
  });
}

// Look outward in each direction. The FIRST piece we meet decides it:
// it attacks the square if it's an enemy slider that moves that way.
function slideAttacker(
  board: Board,
  square: Square,
  by: Color,
  directions: Direction[],
  type: 'rook' | 'bishop'
): boolean {
  for (const [dRow, dCol] of directions) {
    let row = square.row + dRow;
    let col = square.col + dCol;

    while (isInside({ row, col })) {
      const piece = board[row][col];
      if (piece !== null) {
        if (piece.color === by && (piece.type === type || piece.type === 'queen')) {
          return true;
        }
        break; // any other piece blocks the view
      }
      row += dRow;
      col += dCol;
    }
  }
  return false;
}

// Is this square attacked by any piece of color `by`?
export function isSquareAttacked(
  board: Board,
  square: Square,
  by: Color
): boolean {
  // Pawns attack diagonally forward. White pawns attack toward row 0, so a
  // white attacker sits one row BELOW the target square (row + 1).
  const pawnRow = square.row + (by === 'white' ? 1 : -1);
  for (const dCol of [-1, 1]) {
    const from = { row: pawnRow, col: square.col + dCol };
    if (!isInside(from)) continue;
    const piece = board[from.row][from.col];
    if (piece !== null && piece.color === by && piece.type === 'pawn') {
      return true;
    }
  }

  return (
    stepAttacker(board, square, by, 'knight', KNIGHT_JUMPS) ||
    stepAttacker(board, square, by, 'king', ALL_DIRECTIONS) ||
    slideAttacker(board, square, by, ROOK_DIRECTIONS, 'rook') ||
    slideAttacker(board, square, by, BISHOP_DIRECTIONS, 'bishop')
  );
}

export function findKing(board: Board, color: Color): Square | null {
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const piece = board[row][col];
      if (piece && piece.type === 'king' && piece.color === color) {
        return { row, col };
      }
    }
  }
  return null;
}

// Is this color's king attacked? A board with no king is "not in check",
// which keeps small test boards simple.
export function isInCheck(board: Board, color: Color): boolean {
  const king = findKing(board, color);
  if (king === null) return false;
  return isSquareAttacked(board, king, color === 'white' ? 'black' : 'white');
}

// Like isSquareAttacked, but returns the squares of the attacking pieces
// instead of just yes/no. Used to explain WHY something is not allowed.
export function findAttackers(
  board: Board,
  square: Square,
  by: Color
): Square[] {
  const attackers: Square[] = [];

  // Pawns: a white attacker sits one row below the target, a black one above.
  const pawnRow = square.row + (by === 'white' ? 1 : -1);
  for (const dCol of [-1, 1]) {
    const from = { row: pawnRow, col: square.col + dCol };
    if (!isInside(from)) continue;
    const piece = board[from.row][from.col];
    if (piece !== null && piece.color === by && piece.type === 'pawn') {
      attackers.push(from);
    }
  }

  // Knights and kings: look at each fixed offset once.
  const steppers: [PieceType, Direction[]][] = [
    ['knight', KNIGHT_JUMPS],
    ['king', ALL_DIRECTIONS],
  ];
  for (const [type, offsets] of steppers) {
    for (const [dRow, dCol] of offsets) {
      const from = { row: square.row + dRow, col: square.col + dCol };
      if (!isInside(from)) continue;
      const piece = board[from.row][from.col];
      if (piece !== null && piece.color === by && piece.type === type) {
        attackers.push(from);
      }
    }
  }

  // Sliders: walk outward; the first piece met decides it.
  const lines: [Direction[], PieceType][] = [
    [ROOK_DIRECTIONS, 'rook'],
    [BISHOP_DIRECTIONS, 'bishop'],
  ];
  for (const [directions, type] of lines) {
    for (const [dRow, dCol] of directions) {
      let row = square.row + dRow;
      let col = square.col + dCol;

      while (isInside({ row, col })) {
        const piece = board[row][col];
        if (piece !== null) {
          if (piece.color === by && (piece.type === type || piece.type === 'queen')) {
            attackers.push({ row, col });
          }
          break; // any piece ends the line of sight
        }
        row += dRow;
        col += dCol;
      }
    }
  }

  return attackers;
}