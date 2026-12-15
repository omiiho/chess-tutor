import type { Board, GameState, Piece, PieceType, Square } from './types';

const BACK_RANK: PieceType[] = [
  'rook', 'knight', 'bishop', 'queen', 'king', 'bishop', 'knight', 'rook',
];

export function createInitialBoard(): Board {
  const board: Board = Array.from({ length: 8 }, () =>
    Array<Piece | null>(8).fill(null)
  );

  for (let col = 0; col < 8; col++) {
    board[0][col] = { type: BACK_RANK[col], color: 'black' };
    board[1][col] = { type: 'pawn', color: 'black' };
    board[6][col] = { type: 'pawn', color: 'white' };
    board[7][col] = { type: BACK_RANK[col], color: 'white' };
  }
  return board;
}

export function createInitialState(): GameState {
  return {
    board: createInitialBoard(),
    turn: 'white',
    castling: {
      whiteKingSide: true,
      whiteQueenSide: true,
      blackKingSide: true,
      blackQueenSide: true,
    },
    enPassantTarget: null,
    halfmoveClock: 0,
    fullmoveNumber: 1,
  };
}

export function isInside(sq: Square): boolean {
  return sq.row >= 0 && sq.row < 8 && sq.col >= 0 && sq.col < 8;
}

// { row: 7, col: 4 } -> "e1"
export function squareToAlgebraic(sq: Square): string {
  return 'abcdefgh'[sq.col] + (8 - sq.row);
}

// "e1" -> { row: 7, col: 4 }
export function algebraicToSquare(name: string): Square {
  return { row: 8 - Number(name[1]), col: name.charCodeAt(0) - 'a'.charCodeAt(0) };
}

export function squaresEqual(a: Square, b: Square): boolean {
  return a.row === b.row && a.col === b.col;
}