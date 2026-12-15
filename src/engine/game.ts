import type { CastlingRights, GameState, Move, Square } from './types';
import { squaresEqual } from './board';

// Returns a NEW game state with the move played. It does not check legality
// (see moves.ts for that), but it does carry out the special moves.
export function applyMove(state: GameState, move: Move): GameState {
  const { from, to } = move;
  const piece = state.board[from.row][from.col];

  // Nothing to move: return the state unchanged.
  if (!piece) return state;

  const captured = state.board[to.row][to.col];

  // Copy the board so the old state is never modified.
  const board = state.board.map((row) => [...row]);
  board[to.row][to.col] = piece;
  board[from.row][from.col] = null;

  // En passant: a pawn moves diagonally onto the (empty) en passant square.
  // The pawn being captured is NOT on that square. It sits beside the
  // capturing pawn's starting square: same row as `from`, same column as `to`.
  const isEnPassant =
    piece.type === 'pawn' &&
    state.enPassantTarget !== null &&
    squaresEqual(to, state.enPassantTarget) &&
    from.col !== to.col &&
    captured === null;
  if (isEnPassant) {
    board[from.row][to.col] = null;
  }

  // Promotion: a pawn on the last row becomes the chosen piece (default queen).
  const lastRow = piece.color === 'white' ? 0 : 7;
  if (piece.type === 'pawn' && to.row === lastRow) {
    board[to.row][to.col] = {
      type: move.promotion ?? 'queen',
      color: piece.color,
    };
  }

  // Castling: the king moves two columns, so bring the rook across too.
  if (piece.type === 'king' && Math.abs(to.col - from.col) === 2) {
    const kingSide = to.col > from.col;
    const rookFromCol = kingSide ? 7 : 0;
    const rookToCol = kingSide ? 5 : 3;
    board[from.row][rookToCol] = board[from.row][rookFromCol];
    board[from.row][rookFromCol] = null;
  }

  // Castling rights. Moving the king loses both of that color's rights.
  const castling: CastlingRights = { ...state.castling };
  if (piece.type === 'king') {
    if (piece.color === 'white') {
      castling.whiteKingSide = false;
      castling.whiteQueenSide = false;
    } else {
      castling.blackKingSide = false;
      castling.blackQueenSide = false;
    }
  }
  // Any move from or to a rook's home corner loses that right. That covers
  // the rook moving away AND the rook being captured where it stands.
  for (const sq of [from, to]) {
    if (sq.row === 7 && sq.col === 0) castling.whiteQueenSide = false;
    if (sq.row === 7 && sq.col === 7) castling.whiteKingSide = false;
    if (sq.row === 0 && sq.col === 0) castling.blackQueenSide = false;
    if (sq.row === 0 && sq.col === 7) castling.blackKingSide = false;
  }

  // After a two-square pawn move, remember the square it skipped over.
  let enPassantTarget: Square | null = null;
  if (piece.type === 'pawn' && Math.abs(to.row - from.row) === 2) {
    enPassantTarget = { row: (from.row + to.row) / 2, col: from.col };
  }

  // 50-move rule counter: resets on a pawn move or a capture.
  const resetClock = piece.type === 'pawn' || captured !== null;

  return {
    board,
    turn: state.turn === 'white' ? 'black' : 'white',
    castling,
    enPassantTarget,
    halfmoveClock: resetClock ? 0 : state.halfmoveClock + 1,
    // The move number goes up after Black plays.
    fullmoveNumber:
      state.turn === 'black' ? state.fullmoveNumber + 1 : state.fullmoveNumber,
  };
}