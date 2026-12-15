import { describe, it, expect } from 'vitest';
import { algebraicToSquare, createInitialState } from './board';
import { applyMove } from './game';
import { getAllMoves, isLegalMove } from './moves';
import type { GameState } from './types';
import { emptyState, place, targetsOf } from './testUtils';

// Sorts the names so the comparison doesn't depend on the order moves were found.
const names = (...list: string[]) => list.sort();

describe('knight', () => {
  it('has 8 moves from the middle of an empty board', () => {
    const s = emptyState();
    place(s, 'e4', 'knight', 'white');
    expect(targetsOf(s, 'e4')).toEqual(
      names('d2', 'f2', 'c3', 'g3', 'c5', 'g5', 'd6', 'f6')
    );
  });

  it('has only 2 moves in a corner', () => {
    const s = emptyState();
    place(s, 'a1', 'knight', 'white');
    expect(targetsOf(s, 'a1')).toEqual(names('b3', 'c2'));
  });

  it('cannot land on its own pieces but can capture enemies', () => {
    const s = emptyState();
    place(s, 'e4', 'knight', 'white');
    place(s, 'f6', 'pawn', 'white'); // own piece: blocked
    place(s, 'd6', 'pawn', 'black'); // enemy: capturable
    expect(targetsOf(s, 'e4')).toEqual(
      names('d2', 'f2', 'c3', 'g3', 'c5', 'g5', 'd6')
    );
  });

  it('jumps over other pieces', () => {
    expect(targetsOf(createInitialState(), 'g1')).toEqual(names('f3', 'h3'));
  });
});

describe('rook', () => {
  it('has 14 moves from d4 on an empty board', () => {
    const s = emptyState();
    place(s, 'd4', 'rook', 'white');
    expect(targetsOf(s, 'd4')).toHaveLength(14);
  });

  it('stops before its own pieces and on the first enemy piece', () => {
    const s = emptyState();
    place(s, 'd4', 'rook', 'white');
    place(s, 'd6', 'pawn', 'white'); // own: rook can reach d5 but not d6
    place(s, 'f4', 'pawn', 'black'); // enemy: rook can capture on f4, not beyond
    expect(targetsOf(s, 'd4')).toEqual(
      names('d5', 'd3', 'd2', 'd1', 'c4', 'b4', 'a4', 'e4', 'f4')
    );
  });

  it('is completely blocked in the starting position', () => {
    expect(targetsOf(createInitialState(), 'a1')).toEqual([]);
  });
});

describe('bishop', () => {
  it('has 13 moves from d4 on an empty board', () => {
    const s = emptyState();
    place(s, 'd4', 'bishop', 'white');
    expect(targetsOf(s, 'd4')).toHaveLength(13);
  });

  it('is completely blocked in the starting position', () => {
    expect(targetsOf(createInitialState(), 'c1')).toEqual([]);
  });
});

describe('queen', () => {
  it('has 27 moves from d4 on an empty board', () => {
    const s = emptyState();
    place(s, 'd4', 'queen', 'white');
    expect(targetsOf(s, 'd4')).toHaveLength(27);
  });

  it('is completely blocked in the starting position', () => {
    expect(targetsOf(createInitialState(), 'd1')).toEqual([]);
  });
});

describe('king', () => {
  it('has 8 moves from the middle of an empty board', () => {
    const s = emptyState();
    place(s, 'e4', 'king', 'white');
    expect(targetsOf(s, 'e4')).toEqual(
      names('d3', 'e3', 'f3', 'd4', 'f4', 'd5', 'e5', 'f5')
    );
  });

  it('has 3 moves in a corner', () => {
    const s = emptyState();
    place(s, 'a1', 'king', 'white');
    expect(targetsOf(s, 'a1')).toEqual(names('a2', 'b1', 'b2'));
  });

  it('is completely blocked in the starting position', () => {
    expect(targetsOf(createInitialState(), 'e1')).toEqual([]);
  });
});

describe('pawn', () => {
  it('can move 1 or 2 squares from its start square', () => {
    const s = emptyState();
    place(s, 'e2', 'pawn', 'white');
    expect(targetsOf(s, 'e2')).toEqual(names('e3', 'e4'));
  });

  it('can only move 1 square after leaving its start square', () => {
    const s = emptyState();
    place(s, 'e3', 'pawn', 'white');
    expect(targetsOf(s, 'e3')).toEqual(['e4']);
  });

  it('is blocked by a piece directly in front', () => {
    const s = emptyState();
    place(s, 'e2', 'pawn', 'white');
    place(s, 'e3', 'pawn', 'black');
    expect(targetsOf(s, 'e2')).toEqual([]);
  });

  it('cannot jump over a piece to move 2 squares', () => {
    const s = emptyState();
    place(s, 'e2', 'pawn', 'white');
    place(s, 'e4', 'pawn', 'black');
    expect(targetsOf(s, 'e2')).toEqual(['e3']);
  });

  it('captures diagonally but not straight ahead', () => {
    const s = emptyState();
    place(s, 'e4', 'pawn', 'white');
    place(s, 'd5', 'pawn', 'black');
    place(s, 'f5', 'pawn', 'black');
    place(s, 'e5', 'pawn', 'black'); // blocks the pawn and cannot be captured
    expect(targetsOf(s, 'e4')).toEqual(names('d5', 'f5'));
  });

  it('cannot capture its own pieces or move diagonally to empty squares', () => {
    const s = emptyState();
    place(s, 'e4', 'pawn', 'white');
    place(s, 'd5', 'pawn', 'white');
    expect(targetsOf(s, 'e4')).toEqual(['e5']);
  });

  it('moves down the board for black', () => {
    const s = emptyState();
    place(s, 'd7', 'pawn', 'black');
    expect(targetsOf(s, 'd7')).toEqual(names('d6', 'd5'));
  });

  it('does not wrap around the edge of the board', () => {
    const s = emptyState();
    place(s, 'a4', 'pawn', 'white');
    place(s, 'b5', 'pawn', 'black');
    expect(targetsOf(s, 'a4')).toEqual(names('a5', 'b5'));
  });
});

describe('isLegalMove', () => {
  const move = (from: string, to: string) => ({
    from: algebraicToSquare(from),
    to: algebraicToSquare(to),
  });

  it('allows e2 to e4 at the start', () => {
    expect(isLegalMove(createInitialState(), move('e2', 'e4'))).toBe(true);
  });

  it('rejects e2 to e5', () => {
    expect(isLegalMove(createInitialState(), move('e2', 'e5'))).toBe(false);
  });

  it("rejects moving the opponent's piece", () => {
    expect(isLegalMove(createInitialState(), move('e7', 'e6'))).toBe(false);
  });

  it('rejects moving from an empty square', () => {
    expect(isLegalMove(createInitialState(), move('e4', 'e5'))).toBe(false);
  });
});

// "Perft" counts every possible sequence of moves to a given depth. Chess
// programmers use it to check a rules engine, because the correct numbers
// from the starting position are well known: 20, 400, 8902, 197281, ...
function perft(state: GameState, depth: number): number {
  if (depth === 0) return 1;
  const moves = getAllMoves(state);
  if (depth === 1) return moves.length;

  let total = 0;
  for (const move of moves) {
    total += perft(applyMove(state, move), depth - 1);
  }
  return total;
}

describe('opening position', () => {
  it('gives White 20 possible first moves', () => {
    expect(getAllMoves(createInitialState())).toHaveLength(20);
  });

  it('gives Black 20 replies after 1. e4', () => {
    const afterE4 = applyMove(createInitialState(), {
      from: algebraicToSquare('e2'),
      to: algebraicToSquare('e4'),
    });
    expect(getAllMoves(afterE4)).toHaveLength(20);
  });

  it('perft depth 1 = 20', () => {
    expect(perft(createInitialState(), 1)).toBe(20);
  });

  it('perft depth 2 = 400', () => {
    expect(perft(createInitialState(), 2)).toBe(400);
  });

  it('perft depth 3 = 8902', () => {
    expect(perft(createInitialState(), 3)).toBe(8902);
  });

  it('perft depth 4 = 197281', () => {
    expect(perft(createInitialState(), 4)).toBe(197281);
  });
});