import type {
  Board,
  Color,
  GameState,
  Move,
  PieceType,
  Square,
} from './types';
import { isInside, squaresEqual } from './board';
import { applyMove } from './game';
import { isInCheck, isSquareAttacked } from './attacks';
import {
  ALL_DIRECTIONS,
  BISHOP_DIRECTIONS,
  KNIGHT_JUMPS,
  ROOK_DIRECTIONS,
} from './directions';
import type { Direction } from './directions';

// What a pawn is allowed to turn into.
export const PROMOTION_PIECES: PieceType[] = [
  'queen',
  'rook',
  'bishop',
  'knight',
];

// Rook, bishop, queen: keep going in a direction until something blocks it.
function slidingTargets(
  board: Board,
  from: Square,
  color: Color,
  directions: Direction[]
): Square[] {
  const targets: Square[] = [];

  for (const [dRow, dCol] of directions) {
    let row = from.row + dRow;
    let col = from.col + dCol;

    while (isInside({ row, col })) {
      const occupant = board[row][col];

      if (occupant === null) {
        targets.push({ row, col }); // empty: can move here, keep going
      } else {
        if (occupant.color !== color) {
          targets.push({ row, col }); // enemy: can capture, then stop
        }
        break; // any piece ends the slide
      }

      row += dRow;
      col += dCol;
    }
  }
  return targets;
}

// Knight and king: try each fixed offset once, no sliding.
function steppingTargets(
  board: Board,
  from: Square,
  color: Color,
  offsets: Direction[]
): Square[] {
  const targets: Square[] = [];

  for (const [dRow, dCol] of offsets) {
    const square = { row: from.row + dRow, col: from.col + dCol };
    if (!isInside(square)) continue;

    const occupant = board[square.row][square.col];
    if (occupant === null || occupant.color !== color) {
      targets.push(square);
    }
  }
  return targets;
}

// Pawn moves, including en passant.
function pawnTargets(
  board: Board,
  from: Square,
  color: Color,
  enPassant: Square | null
): Square[] {
  const targets: Square[] = [];
  const forward = color === 'white' ? -1 : 1; // white moves up the screen
  const startRow = color === 'white' ? 6 : 1;

  // Forward 1, only if the square is empty.
  const one = { row: from.row + forward, col: from.col };
  if (isInside(one) && board[one.row][one.col] === null) {
    targets.push(one);

    // Forward 2 from the start row, only if both squares are empty.
    const two = { row: from.row + 2 * forward, col: from.col };
    if (from.row === startRow && board[two.row][two.col] === null) {
      targets.push(two);
    }
  }

  // White captures en passant onto rank 6 (row 2), black onto rank 3 (row 5).
  const enPassantRow = color === 'white' ? 2 : 5;

  // Diagonals: capture an enemy piece, or capture en passant onto the
  // empty square the enemy pawn just skipped over.
  for (const dCol of [-1, 1]) {
    const diagonal = { row: from.row + forward, col: from.col + dCol };
    if (!isInside(diagonal)) continue;

    const occupant = board[diagonal.row][diagonal.col];
    if (occupant !== null) {
      if (occupant.color !== color) targets.push(diagonal);
    } else if (
      enPassant !== null &&
      enPassant.row === enPassantRow &&
      squaresEqual(diagonal, enPassant)
    ) {
      targets.push(diagonal);
    }
  }
  return targets;
}

// Castling destinations for a king standing on its home square.
function castlingTargets(
  state: GameState,
  from: Square,
  color: Color
): Square[] {
  const homeRow = color === 'white' ? 7 : 0;
  if (from.row !== homeRow || from.col !== 4) return [];

  const { board, castling } = state;
  const enemy: Color = color === 'white' ? 'black' : 'white';

  // Rule: you cannot castle out of check.
  if (isSquareAttacked(board, from, enemy)) return [];

  const canKingSide =
    color === 'white' ? castling.whiteKingSide : castling.blackKingSide;
  const canQueenSide =
    color === 'white' ? castling.whiteQueenSide : castling.blackQueenSide;

  const hasRook = (col: number) => {
    const piece = board[homeRow][col];
    return piece !== null && piece.type === 'rook' && piece.color === color;
  };
  const isEmpty = (col: number) => board[homeRow][col] === null;
  const isSafe = (col: number) =>
    !isSquareAttacked(board, { row: homeRow, col }, enemy);

  const targets: Square[] = [];

  // King side: f and g must be empty, and the king crosses f and lands on g.
  if (canKingSide && hasRook(7) && isEmpty(5) && isEmpty(6) && isSafe(5) && isSafe(6)) {
    targets.push({ row: homeRow, col: 6 });
  }

  // Queen side: b, c and d must be empty, but only d and c need to be safe.
  // (The rook may pass over an attacked b-square; the king never touches it.)
  if (
    canQueenSide &&
    hasRook(0) &&
    isEmpty(1) &&
    isEmpty(2) &&
    isEmpty(3) &&
    isSafe(3) &&
    isSafe(2)
  ) {
    targets.push({ row: homeRow, col: 2 });
  }
  return targets;
}

// Moves that follow each piece's movement rules. They may still leave the
// mover's own king in check, so they are not yet fully legal.
export function getPseudoLegalMovesFrom(
  state: GameState,
  from: Square
): Square[] {
  const piece = state.board[from.row][from.col];
  if (!piece) return [];

  const { board } = state;
  switch (piece.type) {
    case 'knight':
      return steppingTargets(board, from, piece.color, KNIGHT_JUMPS);
    case 'king':
      return [
        ...steppingTargets(board, from, piece.color, ALL_DIRECTIONS),
        ...castlingTargets(state, from, piece.color),
      ];
    case 'rook':
      return slidingTargets(board, from, piece.color, ROOK_DIRECTIONS);
    case 'bishop':
      return slidingTargets(board, from, piece.color, BISHOP_DIRECTIONS);
    case 'queen':
      return slidingTargets(board, from, piece.color, ALL_DIRECTIONS);
    case 'pawn':
      return pawnTargets(board, from, piece.color, state.enPassantTarget);
  }
}

// Fully legal moves: pseudo-legal moves that don't leave your own king
// in check. We play each one on a copy and look at the result.
export function getMovesFrom(state: GameState, from: Square): Square[] {
  const piece = state.board[from.row][from.col];
  if (!piece) return [];

  return getPseudoLegalMovesFrom(state, from).filter((to) => {
    const after = applyMove(state, { from, to });
    return !isInCheck(after.board, piece.color);
  });
}

// Would this pawn move land on the last row?
export function isPromotionMove(
  state: GameState,
  from: Square,
  to: Square
): boolean {
  const piece = state.board[from.row][from.col];
  if (!piece || piece.type !== 'pawn') return false;
  return to.row === (piece.color === 'white' ? 0 : 7);
}

// Every legal move available to the player whose turn it is.
// A promotion counts as four moves: one per piece the pawn can become.
export function getAllMoves(state: GameState): Move[] {
  const moves: Move[] = [];
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const piece = state.board[row][col];
      if (piece && piece.color === state.turn) {
        const from = { row, col };
        for (const to of getMovesFrom(state, from)) {
          if (isPromotionMove(state, from, to)) {
            for (const promotion of PROMOTION_PIECES) {
              moves.push({ from, to, promotion });
            }
          } else {
            moves.push({ from, to });
          }
        }
      }
    }
  }
  return moves;
}

// Is this specific move allowed right now?
export function isLegalMove(state: GameState, move: Move): boolean {
  const piece = state.board[move.from.row][move.from.col];
  if (!piece || piece.color !== state.turn) return false;

  // A promotion piece may only be given on a promoting move, and it can't
  // be a pawn or a king.
  const promoting = isPromotionMove(state, move.from, move.to);
  if (
    move.promotion !== undefined &&
    !(promoting && PROMOTION_PIECES.includes(move.promotion))
  ) {
    return false;
  }

  return getMovesFrom(state, move.from).some((sq) => squaresEqual(sq, move.to));
}