import { describe, it, expect } from 'vitest';
import { algebraicToSquare, createInitialState } from './board';
import { applyMove } from './game';
import { isInCheck, isSquareAttacked } from './attacks';
import { getStatus } from './status';
import { emptyState, place, targetsOf } from './testUtils';
import type { GameState } from './types';

const sq = algebraicToSquare;
const names = (...list: string[]) => list.sort();

// Plays a list of moves without checking legality: play(state, ['e2', 'e4'], ...)
function play(state: GameState, ...moves: [string, string][]): GameState {
  return moves.reduce(
    (s, [from, to]) => applyMove(s, { from: sq(from), to: sq(to) }),
    state
  );
}

describe('isSquareAttacked', () => {
  it('white pawns attack diagonally forward, even onto empty squares', () => {
    const s = emptyState();
    place(s, 'e4', 'pawn', 'white');
    expect(isSquareAttacked(s.board, sq('d5'), 'white')).toBe(true);
    expect(isSquareAttacked(s.board, sq('f5'), 'white')).toBe(true);
    expect(isSquareAttacked(s.board, sq('e5'), 'white')).toBe(false); // straight ahead
    expect(isSquareAttacked(s.board, sq('d3'), 'white')).toBe(false); // behind
  });

  it('black pawns attack diagonally downward', () => {
    const s = emptyState();
    place(s, 'e5', 'pawn', 'black');
    expect(isSquareAttacked(s.board, sq('d4'), 'black')).toBe(true);
    expect(isSquareAttacked(s.board, sq('d6'), 'black')).toBe(false);
  });

  it('a rook attack is blocked by any piece in the way', () => {
    const s = emptyState();
    place(s, 'a1', 'rook', 'white');
    expect(isSquareAttacked(s.board, sq('a8'), 'white')).toBe(true);
    place(s, 'a4', 'pawn', 'black');
    expect(isSquareAttacked(s.board, sq('a8'), 'white')).toBe(false);
    expect(isSquareAttacked(s.board, sq('a4'), 'white')).toBe(true);
  });

  it('knights attack in an L shape', () => {
    const s = emptyState();
    place(s, 'e4', 'knight', 'white');
    expect(isSquareAttacked(s.board, sq('d6'), 'white')).toBe(true);
    expect(isSquareAttacked(s.board, sq('e6'), 'white')).toBe(false);
  });
});

describe('isInCheck', () => {
  it('detects a rook giving check along a file', () => {
    const s = emptyState();
    place(s, 'e1', 'king', 'white');
    place(s, 'e8', 'rook', 'black');
    expect(isInCheck(s.board, 'white')).toBe(true);
  });

  it('is not check when a piece blocks the line', () => {
    const s = emptyState();
    place(s, 'e1', 'king', 'white');
    place(s, 'e8', 'rook', 'black');
    place(s, 'e4', 'pawn', 'white');
    expect(isInCheck(s.board, 'white')).toBe(false);
  });

  it('detects a bishop giving check along a diagonal', () => {
    const s = emptyState();
    place(s, 'e1', 'king', 'white');
    place(s, 'h4', 'bishop', 'black');
    expect(isInCheck(s.board, 'white')).toBe(true);
  });

  it('detects a pawn check, but only from the correct side', () => {
    const front = emptyState();
    place(front, 'e4', 'king', 'white');
    place(front, 'd5', 'pawn', 'black');
    expect(isInCheck(front.board, 'white')).toBe(true);

    const behind = emptyState();
    place(behind, 'e4', 'king', 'white');
    place(behind, 'd3', 'pawn', 'black');
    expect(isInCheck(behind.board, 'white')).toBe(false);
  });

  it('is false when there is no king on the board', () => {
    expect(isInCheck(emptyState().board, 'white')).toBe(false);
  });
});

describe('legal moves must not leave your king in check', () => {
  it('a pinned knight cannot move at all', () => {
    const s = emptyState();
    place(s, 'e1', 'king', 'white');
    place(s, 'e4', 'knight', 'white');
    place(s, 'e8', 'rook', 'black');
    expect(targetsOf(s, 'e4')).toEqual([]);
  });

  it('a pinned rook can only move along the line of the pin', () => {
    const s = emptyState();
    place(s, 'e1', 'king', 'white');
    place(s, 'e4', 'rook', 'white');
    place(s, 'e8', 'rook', 'black');
    expect(targetsOf(s, 'e4')).toEqual(
      names('e2', 'e3', 'e5', 'e6', 'e7', 'e8')
    );
  });

  it('the king cannot step onto an attacked square', () => {
    const s = emptyState();
    place(s, 'e1', 'king', 'white');
    place(s, 'd8', 'rook', 'black'); // attacks the whole d-file
    expect(targetsOf(s, 'e1')).toEqual(names('e2', 'f1', 'f2'));
  });

  it('when in check, only a move that blocks it is allowed', () => {
    const s = emptyState();
    place(s, 'e1', 'king', 'white');
    place(s, 'e8', 'rook', 'black'); // gives check down the e-file
    place(s, 'a4', 'rook', 'white');
    expect(targetsOf(s, 'a4')).toEqual(['e4']);
  });

  it('the king can capture an undefended attacker', () => {
    const s = emptyState();
    place(s, 'e1', 'king', 'white');
    place(s, 'e2', 'rook', 'black');
    expect(targetsOf(s, 'e1')).toEqual(names('d1', 'e2', 'f1'));
  });

  it('the king cannot capture a defended piece', () => {
    const s = emptyState();
    place(s, 'e1', 'king', 'white');
    place(s, 'e2', 'rook', 'black');
    place(s, 'a2', 'rook', 'black'); // defends e2 along the 2nd rank
    expect(targetsOf(s, 'e1')).toEqual(names('d1', 'f1'));
  });
});

describe('game status', () => {
  it('is "playing" at the start', () => {
    expect(getStatus(createInitialState())).toBe('playing');
  });

  it('is "check" when the king is attacked but can escape', () => {
    const s = emptyState('white');
    place(s, 'e1', 'king', 'white');
    place(s, 'e8', 'rook', 'black');
    expect(getStatus(s)).toBe('check');
  });

  it("detects fool's mate (the fastest checkmate)", () => {
    const s = play(
      createInitialState(),
      ['f2', 'f3'],
      ['e7', 'e5'],
      ['g2', 'g4'],
      ['d8', 'h4']
    );
    expect(getStatus(s)).toBe('checkmate');
  });

  it('detects stalemate: no legal moves but not in check', () => {
    const s = emptyState('black');
    place(s, 'h8', 'king', 'black');
    place(s, 'f7', 'king', 'white');
    place(s, 'g6', 'queen', 'white');
    expect(isInCheck(s.board, 'black')).toBe(false);
    expect(getStatus(s)).toBe('stalemate');
  });
});