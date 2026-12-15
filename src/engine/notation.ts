import type { GameState, Move, PieceType } from './types';
import { squareToAlgebraic, squaresEqual } from './board';
import { applyMove } from './game';
import { isInCheck } from './attacks';
import { getAllMoves, isPromotionMove } from './moves';

const PIECE_LETTERS: Record<PieceType, string> = {
  king: 'K',
  queen: 'Q',
  rook: 'R',
  bishop: 'B',
  knight: 'N',
  pawn: '', // pawns have no letter
};

const FILES = 'abcdefgh';

// If two identical pieces could reach the same square, say which one moved:
// by file if that's enough (Nbd2), else by rank (R1a3), else both (Qh4e1).
function disambiguation(state: GameState, move: Move, type: PieceType): string {
  const rivals = getAllMoves(state).filter(
    (m) =>
      !squaresEqual(m.from, move.from) &&
      squaresEqual(m.to, move.to) &&
      state.board[m.from.row][m.from.col]?.type === type
  );
  if (rivals.length === 0) return '';

  const sharesFile = rivals.some((m) => m.from.col === move.from.col);
  const sharesRank = rivals.some((m) => m.from.row === move.from.row);

  if (!sharesFile) return FILES[move.from.col];
  if (!sharesRank) return String(8 - move.from.row);
  return squareToAlgebraic(move.from);
}

// Standard algebraic notation for a move, e.g. "e4", "Nxe5", "O-O", "e8=Q+".
// `state` is the position BEFORE the move is played.
export function toSan(state: GameState, move: Move): string {
  const { from, to } = move;
  const piece = state.board[from.row][from.col];
  if (!piece) return '';

  const target = state.board[to.row][to.col];
  // A pawn that changes file onto an empty square can only be en passant.
  const isEnPassant = piece.type === 'pawn' && from.col !== to.col && target === null;
  const isCapture = target !== null || isEnPassant;

  let san: string;

  if (piece.type === 'king' && Math.abs(to.col - from.col) === 2) {
    san = to.col > from.col ? 'O-O' : 'O-O-O';
  } else if (piece.type === 'pawn') {
    // Pawn captures start with the pawn's file: "exd5".
    san = (isCapture ? FILES[from.col] + 'x' : '') + squareToAlgebraic(to);
    if (isPromotionMove(state, from, to)) {
      san += '=' + PIECE_LETTERS[move.promotion ?? 'queen'];
    }
  } else {
    san =
      PIECE_LETTERS[piece.type] +
      disambiguation(state, move, piece.type) +
      (isCapture ? 'x' : '') +
      squareToAlgebraic(to);
  }

  // "+" for check, "#" for checkmate.
  const after = applyMove(state, move);
  if (isInCheck(after.board, after.turn)) {
    san += getAllMoves(after).length === 0 ? '#' : '+';
  }
  return san;
}