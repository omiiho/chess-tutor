import { describe, it, expect } from 'vitest';
import { algebraicToSquare, createInitialState } from './board';
import { applyMove } from './game';

// Small helper so tests read like chess: move('e2', 'e4')
const move = (from: string, to: string) => ({
  from: algebraicToSquare(from),
  to: algebraicToSquare(to),
});

const at = (state: ReturnType<typeof createInitialState>, name: string) => {
  const sq = algebraicToSquare(name);
  return state.board[sq.row][sq.col];
};

describe('applyMove', () => {
  it('moves the piece and switches the turn', () => {
    const next = applyMove(createInitialState(), move('e2', 'e4'));
    expect(at(next, 'e4')).toEqual({ type: 'pawn', color: 'white' });
    expect(at(next, 'e2')).toBeNull();
    expect(next.turn).toBe('black');
  });

  it('does not modify the original state', () => {
    const start = createInitialState();
    applyMove(start, move('e2', 'e4'));
    expect(at(start, 'e2')).toEqual({ type: 'pawn', color: 'white' });
    expect(at(start, 'e4')).toBeNull();
    expect(start.turn).toBe('white');
  });

  it('increases the move number only after Black moves', () => {
    const afterWhite = applyMove(createInitialState(), move('e2', 'e4'));
    expect(afterWhite.fullmoveNumber).toBe(1);
    const afterBlack = applyMove(afterWhite, move('e7', 'e5'));
    expect(afterBlack.fullmoveNumber).toBe(2);
  });

  it('counts quiet moves and resets the clock on a pawn move', () => {
    const afterKnight = applyMove(createInitialState(), move('g1', 'f3'));
    expect(afterKnight.halfmoveClock).toBe(1);
    const afterPawn = applyMove(afterKnight, move('e7', 'e5'));
    expect(afterPawn.halfmoveClock).toBe(0);
  });

  it('removes a captured piece', () => {
    let state = createInitialState();
    state = applyMove(state, move('e2', 'e4'));
    state = applyMove(state, move('d7', 'd5'));
    state = applyMove(state, move('e4', 'd5')); // white pawn captures
    expect(at(state, 'd5')).toEqual({ type: 'pawn', color: 'white' });
    expect(state.board.flat().filter(Boolean)).toHaveLength(31);
  });

  it('returns the same state if the from-square is empty', () => {
    const start = createInitialState();
    expect(applyMove(start, move('e4', 'e5'))).toBe(start);
  });
});