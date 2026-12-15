import type { Board, Color, GameState, Move, Square } from './types';
import { isInside, squaresEqual } from './board';

// A direction is [row change, column change].
// Row 0 is the top of the screen, so "up" means row - 1.
type Direction = [number, number];

const ROOK_DIRECTIONS: Direction[] = [
  [-1, 0], // up
  [1, 0],  // down
  [0, -1], // left
  [0, 1],  // right
];

const BISHOP_DIRECTIONS: Direction[] = [
  [-1, -1], // up-left
  [-1, 1],  // up-right
  [1, -1],  // down-left
  [1, 1],   // down-right
];

// Queens slide in all 8 directions. Kings step 1 square in all 8.
const ALL_DIRECTIONS: Direction[] = [...ROOK_DIRECTIONS, ...BISHOP_DIRECTIONS];

// The knight's "L": 2 squares one way, 1 square the other.
const KNIGHT_JUMPS: Direction[] = [
  [-2, -1], [-2, 1], [-1, -2], [-1, 2],
  [1, -2], [1, 2], [2, -1], [2, 1],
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

// Every square the piece on `from` can move to.
export function getMovesFrom(state: GameState, from: Square): Square[] {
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

// Every move available to the player whose turn it is.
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