import { describe, it, expect } from 'vitest';
import {
  algebraicToSquare,
  createInitialState,
  squareToAlgebraic,
} from './board';
import { findAttackers } from './attacks';
import { explainIllegalMove } from './explain';
import { parseFen } from './fen';
import type { GameState } from './types';

const sq = algebraicToSquare;
const START = createInitialState();

// why(state, 'c1', 'e3') asks: why can't the piece on c1 go to e3?
const why = (state: GameState, from: string, to: string) =>
  explainIllegalMove(state, sq(from), sq(to));

describe('findAttackers', () => {
  it('lists every piece attacking a square', () => {
    const s = parseFen('4r2k/8/8/8/8/3n4/8/4K3 w - - 0 1');
    const names = findAttackers(s.board, sq('e1'), 'black')
      .map(squareToAlgebraic)
      .sort();
    expect(names).toEqual(['d3', 'e8']);
  });

  it('ignores a slider whose line is blocked', () => {
    const s = parseFen('4r2k/8/8/8/4P3/8/8/4K3 w - - 0 1');
    expect(findAttackers(s.board, sq('e1'), 'black')).toEqual([]);
  });

  it('finds a pawn attacker', () => {
    const s = parseFen('7k/8/8/8/8/8/3p4/4K3 w - - 0 1');
    expect(findAttackers(s.board, sq('e1'), 'black').map(squareToAlgebraic)).toEqual(
      ['d2']
    );
  });
});

describe('legal moves need no explanation', () => {
  it('returns null for e2 to e4', () => {
    expect(why(START, 'e2', 'e4')).toBeNull();
  });

  it('returns null for a legal castling move', () => {
    const s = parseFen('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
    expect(why(s, 'e1', 'g1')).toBeNull();
  });
});

describe('basic mistakes', () => {
  it('there is no piece on the square', () => {
    expect(why(START, 'e4', 'e5')?.code).toBe('no-piece');
  });

  it("it is the other player's piece", () => {
    expect(why(START, 'e7', 'e6')?.code).toBe('not-your-turn');
  });

  it('moving onto your own piece', () => {
    const result = why(START, 'g1', 'e2');
    expect(result?.code).toBe('own-piece');
    expect(result?.text).toContain('your own pawn on e2');
  });
});

describe('wrong direction and blocked paths', () => {
  it('a knight must move in an L', () => {
    const result = why(START, 'g1', 'g3');
    expect(result?.code).toBe('wrong-direction');
    expect(result?.text).toContain('L shape');
  });

  it('a bishop moves only diagonally', () => {
    const result = why(START, 'c1', 'c3');
    expect(result?.code).toBe('wrong-direction');
    expect(result?.text).toContain('diagonally');
  });

  it('a bishop is blocked by its own pawn', () => {
    const result = why(START, 'c1', 'e3');
    expect(result?.code).toBe('blocked');
    expect(result?.text).toContain('your pawn on d2');
  });

  it('a rook moves only in straight lines', () => {
    expect(why(START, 'a1', 'b3')?.text).toContain('straight lines');
  });

  it('a rook is blocked by its own pawn', () => {
    expect(why(START, 'a1', 'a3')?.text).toContain('your pawn on a2');
  });

  it('a queen is blocked', () => {
    const result = why(START, 'd1', 'd3');
    expect(result?.code).toBe('blocked');
    expect(result?.text).toContain('your pawn on d2');
  });

  it('a queen cannot move like a knight', () => {
    expect(why(START, 'd1', 'e3')?.code).toBe('wrong-direction');
  });

  it('a king moves only one square', () => {
    const result = why(START, 'e1', 'e3');
    expect(result?.code).toBe('wrong-direction');
    expect(result?.text).toContain('one square at a time');
  });
});

describe('pawn mistakes', () => {
  it('cannot move three squares', () => {
    expect(why(START, 'e2', 'e5')?.text).toContain('one square at a time');
  });

  it('can move two squares only on its first move', () => {
    const s = parseFen('4k3/8/8/8/8/4P3/8/4K3 w - - 0 1');
    expect(why(s, 'e3', 'e5')?.text).toContain('only on its first move');
  });

  it('cannot capture straight ahead', () => {
    const s = parseFen('4k3/8/8/8/4p3/4P3/8/4K3 w - - 0 1');
    const result = why(s, 'e3', 'e4');
    expect(result?.code).toBe('blocked');
    expect(result?.text).toContain('straight ahead');
  });

  it('cannot jump over a piece on its first move', () => {
    const s = parseFen('4k3/8/8/8/8/4n3/4P3/4K3 w - - 0 1');
    const result = why(s, 'e2', 'e4');
    expect(result?.code).toBe('blocked');
    expect(result?.text).toContain('enemy knight on e3');
  });

  it('cannot move diagonally without a capture', () => {
    const result = why(START, 'e2', 'd3');
    expect(result?.code).toBe('no-capture');
    expect(result?.text).toContain('only to capture');
  });

  it('cannot move backward', () => {
    const s = parseFen('4k3/8/8/8/8/4P3/8/4K3 w - - 0 1');
    expect(why(s, 'e3', 'e2')?.text).toContain('backward');
  });

  it('cannot move sideways', () => {
    const s = parseFen('4k3/8/8/8/8/4P3/8/4K3 w - - 0 1');
    expect(why(s, 'e3', 'd3')?.text).toContain('sideways');
  });
});

describe('king safety', () => {
  it('explains a move that ignores a check', () => {
    const s = parseFen('4r2k/8/8/8/R7/8/8/4K3 w - - 0 1');
    const result = why(s, 'a4', 'a5');
    expect(result?.code).toBe('in-check');
    expect(result?.text).toContain('in check');
    expect(result?.text).toContain('enemy rook on e8');
  });

  it('the move that blocks the check is fine', () => {
    const s = parseFen('4r2k/8/8/8/R7/8/8/4K3 w - - 0 1');
    expect(why(s, 'a4', 'e4')).toBeNull();
  });

  it('explains a double check', () => {
    const s = parseFen('4r2k/8/8/8/R7/3n4/8/4K3 w - - 0 1');
    const result = why(s, 'a4', 'a5');
    expect(result?.code).toBe('in-check');
    expect(result?.text).toContain('two pieces');
  });

  it('explains a pinned piece', () => {
    const s = parseFen('4r2k/8/8/8/4N3/8/8/4K3 w - - 0 1');
    const result = why(s, 'e4', 'f6');
    expect(result?.code).toBe('pinned');
    expect(result?.text).toContain('pinned');
    expect(result?.text).toContain('enemy rook on e8');
  });

  it('the king cannot step onto an attacked square', () => {
    const s = parseFen('3r3k/8/8/8/8/8/8/4K3 w - - 0 1');
    const result = why(s, 'e1', 'd1');
    expect(result?.code).toBe('king-into-attack');
    expect(result?.text).toContain('enemy rook on d8');
  });

  it('the king cannot capture a protected piece', () => {
    const s = parseFen('7k/8/8/8/8/8/r3r3/4K3 w - - 0 1');
    const result = why(s, 'e1', 'e2');
    expect(result?.code).toBe('king-into-attack');
    expect(result?.text).toContain('protected');
  });
});

describe('castling', () => {
  it('a piece is in the way', () => {
    const s = parseFen('r3k2r/8/8/8/8/8/8/RN2K2R w KQkq - 0 1');
    const result = why(s, 'e1', 'c1');
    expect(result?.code).toBe('castling');
    expect(result?.text).toContain('your knight on b1');
  });

  it('the king or rook has already moved', () => {
    const s = parseFen('r3k2r/8/8/8/8/8/8/R3K2R w kq - 0 1');
    expect(why(s, 'e1', 'g1')?.text).toContain('already moved');
  });

  it('not while in check', () => {
    const s = parseFen('4r1k1/8/8/8/8/8/8/R3K2R w KQ - 0 1');
    expect(why(s, 'e1', 'g1')?.text).toContain('in check');
  });

  it('not through an attacked square', () => {
    const s = parseFen('5r1k/8/8/8/8/8/8/R3K2R w KQ - 0 1');
    expect(why(s, 'e1', 'g1')?.text).toContain('pass through f1');
  });

  it('not onto an attacked square', () => {
    const s = parseFen('6rk/8/8/8/8/8/8/R3K2R w KQ - 0 1');
    expect(why(s, 'e1', 'g1')?.text).toContain('land on g1');
  });
});

describe('culprit squares', () => {
  it('points at the piece blocking a bishop', () => {
    expect(why(START, 'c1', 'e3')?.culprit).toEqual(sq('d2'));
  });

  it('points at the piece blocking a pawn', () => {
    const s = parseFen('4k3/8/8/8/8/4n3/4P3/4K3 w - - 0 1');
    expect(why(s, 'e2', 'e4')?.culprit).toEqual(sq('e3'));
  });

  it('points at the piece giving check', () => {
    const s = parseFen('4r2k/8/8/8/R7/8/8/4K3 w - - 0 1');
    expect(why(s, 'a4', 'a5')?.culprit).toEqual(sq('e8'));
  });

  it('points at the piece doing the pinning', () => {
    const s = parseFen('4r2k/8/8/8/4N3/8/8/4K3 w - - 0 1');
    expect(why(s, 'e4', 'f6')?.culprit).toEqual(sq('e8'));
  });

  it("points at the piece that attacks the king's destination", () => {
    const s = parseFen('3r3k/8/8/8/8/8/8/4K3 w - - 0 1');
    expect(why(s, 'e1', 'd1')?.culprit).toEqual(sq('d8'));
  });

  it('points at the piece in the way of castling', () => {
    const s = parseFen('r3k2r/8/8/8/8/8/8/RN2K2R w KQkq - 0 1');
    expect(why(s, 'e1', 'c1')?.culprit).toEqual(sq('b1'));
  });

  it('has no culprit when the piece just moves the wrong way', () => {
    expect(why(START, 'g1', 'g3')?.culprit).toBeUndefined();
  });
});