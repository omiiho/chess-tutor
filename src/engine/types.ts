export type Color = 'white' | 'black';

export type PieceType =
  | 'pawn'
  | 'knight'
  | 'bishop'
  | 'rook'
  | 'queen'
  | 'king';

export interface Piece {
  type: PieceType;
  color: Color;
}

// row 0 = rank 8 (top of the screen), col 0 = file "a"
export interface Square {
  row: number;
  col: number;
}

export type Board = (Piece | null)[][];

export interface CastlingRights {
  whiteKingSide: boolean;
  whiteQueenSide: boolean;
  blackKingSide: boolean;
  blackQueenSide: boolean;
}

export interface GameState {
  board: Board;
  turn: Color;
  castling: CastlingRights;
  enPassantTarget: Square | null; // square a pawn can capture onto en passant
  halfmoveClock: number;          // for the 50-move rule
  fullmoveNumber: number;
}

export interface Move {
  from: Square;
  to: Square;
  promotion?: PieceType;
}