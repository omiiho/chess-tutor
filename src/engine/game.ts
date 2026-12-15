import type { GameState, Move } from './types';

// Returns a NEW game state with the move played.
// For now this does not check whether the move is legal.
export function applyMove(state: GameState, move: Move): GameState {
  const { from, to } = move;
  const piece = state.board[from.row][from.col];

  // Nothing to move: return the state unchanged.
  if (!piece) return state;

  const captured = state.board[to.row][to.col];

  // Copy the board (a new outer array and a new array for each row),
  // so the old state is never modified.
  const board = state.board.map((row) => [...row]);
  board[to.row][to.col] = piece;
  board[from.row][from.col] = null;

  // 50-move rule counter: resets on a pawn move or a capture.
  const resetClock = piece.type === 'pawn' || captured !== null;

  return {
    ...state,
    board,
    turn: state.turn === 'white' ? 'black' : 'white',
    enPassantTarget: null,
    halfmoveClock: resetClock ? 0 : state.halfmoveClock + 1,
    // The move number goes up after Black plays.
    fullmoveNumber:
      state.turn === 'black' ? state.fullmoveNumber + 1 : state.fullmoveNumber,
  };
}