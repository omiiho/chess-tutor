import type { GameState, Piece, PieceType } from './types';
import { algebraicToSquare } from './board';

export const START_FEN =
  'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

const LETTER_TO_TYPE: Record<string, PieceType> = {
  p: 'pawn',
  n: 'knight',
  b: 'bishop',
  r: 'rook',
  q: 'queen',
  k: 'king',
};

// A FEN string has 6 parts separated by spaces:
//   1. pieces, rank 8 first, "/" between ranks. Uppercase = white.
//      A digit means that many empty squares.
//   2. whose turn: w or b
//   3. castling rights: K Q k q (or - for none)
//   4. en passant square (or -)
//   5. halfmove clock   6. move number
export function parseFen(fen: string): GameState {
  const [placement, turn, castling, enPassant, halfmove, fullmove] = fen
    .trim()
    .split(/\s+/);

  const board = placement.split('/').map((rank) => {
    const row: (Piece | null)[] = [];
    for (const ch of rank) {
      if (ch >= '1' && ch <= '8') {
        for (let i = 0; i < Number(ch); i++) row.push(null);
      } else {
        row.push({
          type: LETTER_TO_TYPE[ch.toLowerCase()],
          color: ch === ch.toUpperCase() ? 'white' : 'black',
        });
      }
    }
    return row;
  });

  return {
    board,
    turn: turn === 'b' ? 'black' : 'white',
    castling: {
      whiteKingSide: castling.includes('K'),
      whiteQueenSide: castling.includes('Q'),
      blackKingSide: castling.includes('k'),
      blackQueenSide: castling.includes('q'),
    },
    enPassantTarget:
      enPassant && enPassant !== '-' ? algebraicToSquare(enPassant) : null,
    halfmoveClock: Number(halfmove) || 0,
    fullmoveNumber: Number(fullmove) || 1,
  };
}