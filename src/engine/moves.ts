import type { Board, Color, GameState, Move, Square } from './types';
import { isInside, squaresEqual } from './board';
import { applyMove } from './game';
import { isInCheck } from './attacks';
import {
  ALL_DIRECTIONS,
  BISHOP_DIRECTIONS,
  KNIGHT_JUMPS,
  ROOK_DIRECTIONS,
} from './directions';
import type { Direction } from './directions';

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

// Basic pawn moves. (En passant and promotion come in a later step.)
function pawnTargets(board: Board, from: Square, color: Color): Square[] {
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

  // Diagonal captures, only onto an enemy piece.
  for (const dCol of [-1, 1]) {
    const diagonal = { row: from.row + forward, col: from.col + dCol };
    if (!isInside(diagonal)) continue;

    const occupant = board[diagonal.row][diagonal.col];
    if (occupant !== null && occupant.color !== color) {
      targets.push(diagonal);
    }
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
      return steppingTargets(board, from, piece.color, ALL_DIRECTIONS);
    case 'rook':
      return slidingTargets(board, from, piece.color, ROOK_DIRECTIONS);
    case 'bishop':
      return slidingTargets(board, from, piece.color, BISHOP_DIRECTIONS);
    case 'queen':
      return slidingTargets(board, from, piece.color, ALL_DIRECTIONS);
    case 'pawn':
      return pawnTargets(board, from, piece.color);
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

// Every legal move available to the player whose turn it is.
export function getAllMoves(state: GameState): Move[] {
  const moves: Move[] = [];
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const piece = state.board[row][col];
      if (piece && piece.color === state.turn) {
        const from = { row, col };
        for (const to of getMovesFrom(state, from)) {
          moves.push({ from, to });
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
  return getMovesFrom(state, move.from).some((sq) => squaresEqual(sq, move.to));
}