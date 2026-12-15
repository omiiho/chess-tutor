import { describe, it, expect } from 'vitest';
import { algebraicToSquare, createInitialState } from './board';
import { applyMove } from './game';
import { parseFen } from './fen';
import { isInsufficientMaterial, positionKey } from './draws';
import { getStatus } from './status';
import type { GameState } from './types';

const sq = algebraicToSquare;

// Plays moves from the start and returns EVERY position along the way.
function playAll(...moves: [string, string][]): GameState[] {
  const positions = [createInitialState()];
  for (const [from, to] of moves) {
    const previous = positions[positions.length - 1];
    positions.push(applyMove(previous, { from: sq(from), to: sq(to) }));
  }
  return positions;
}

const lastOf = (positions: GameState[]) => positions[positions.length - 1];

describe('insufficient material', () => {
  const cases: [string, string, boolean][] = [
    ['king vs king', '4k3/8/8/8/8/8/8/4K3 w - - 0 1', true],
    ['king and bishop vs king', '4k3/8/8/8/8/8/8/2B1K3 w - - 0 1', true],
    ['king and knight vs king', '4k3/8/8/8/8/8/8/1N2K3 w - - 0 1', true],
    ['bishops on the same color', '4kb2/8/8/8/8/8/8/2B1K3 w - - 0 1', true],
    ['bishops on different colors', '2b1k3/8/8/8/8/8/8/2B1K3 w - - 0 1', false],
    ['knight vs knight', '1n2k3/8/8/8/8/8/8/1N2K3 w - - 0 1', false],
    ['king and rook vs king', '4k3/8/8/8/8/8/8/R3K3 w - - 0 1', false],
    ['king and queen vs king', '4k3/8/8/8/8/8/8/Q3K3 w - - 0 1', false],
    ['king and pawn vs king', '4k3/8/8/8/8/8/P7/4K3 w - - 0 1', false],
  ];

  for (const [name, fen, expected] of cases) {
    it(`${name}: ${expected ? 'draw' : 'play on'}`, () => {
      expect(isInsufficientMaterial(parseFen(fen))).toBe(expected);
    });
  }

  it('is reported as the game status', () => {
    expect(getStatus(parseFen('4k3/8/8/8/8/8/8/4K3 w - - 0 1'))).toBe(
      'insufficient-material'
    );
  });
});

describe('50-move rule', () => {
  it('is not a draw yet after 99 half-moves', () => {
    expect(getStatus(parseFen('4k3/8/8/8/8/8/8/R3K3 w - - 99 80'))).toBe('playing');
  });

  it('is a draw at 100 half-moves', () => {
    expect(getStatus(parseFen('4k3/8/8/8/8/8/8/R3K3 w - - 100 80'))).toBe(
      'fifty-move'
    );
  });

  it('a quiet move can reach the limit', () => {
    const s = parseFen('4k3/8/8/8/8/8/P7/R3K3 w - - 99 80');
    const next = applyMove(s, { from: sq('a1'), to: sq('b1') });
    expect(next.halfmoveClock).toBe(100);
    expect(getStatus(next)).toBe('fifty-move');
  });

  it('a pawn move resets the clock', () => {
    const s = parseFen('4k3/8/8/8/8/8/P7/R3K3 w - - 99 80');
    const next = applyMove(s, { from: sq('a2'), to: sq('a3') });
    expect(next.halfmoveClock).toBe(0);
    expect(getStatus(next)).toBe('playing');
  });

  it('checkmate still wins over the 50-move rule', () => {
    // Back-rank mate: the black king is boxed in by its own pawns.
    const s = parseFen('R5k1/5ppp/8/8/8/8/8/4K3 b - - 100 60');
    expect(getStatus(s)).toBe('checkmate');
  });
});

describe('threefold repetition', () => {
  // Both sides move a knight out and back: the start position returns.
  const SHUFFLE: [string, string][] = [
    ['g1', 'f3'],
    ['g8', 'f6'],
    ['f3', 'g1'],
    ['f6', 'g8'],
  ];

  it('is not a draw the second time a position appears', () => {
    const positions = playAll(...SHUFFLE);
    expect(positionKey(lastOf(positions))).toBe(positionKey(positions[0]));
    expect(getStatus(lastOf(positions), positions)).toBe('playing');
  });

  it('is a draw the third time', () => {
    const positions = playAll(...SHUFFLE, ...SHUFFLE);
    expect(getStatus(lastOf(positions), positions)).toBe('repetition');
  });
});

describe('positionKey', () => {
  it('ignores the move counters', () => {
    const a = parseFen('4k3/8/8/8/8/8/8/R3K3 w - - 0 1');
    const b = parseFen('4k3/8/8/8/8/8/8/R3K3 w - - 37 60');
    expect(positionKey(a)).toBe(positionKey(b));
  });

  it('differs when a different side is to move', () => {
    const white = parseFen('4k3/8/8/8/8/8/8/R3K3 w - - 0 1');
    const black = parseFen('4k3/8/8/8/8/8/8/R3K3 b - - 0 1');
    expect(positionKey(white)).not.toBe(positionKey(black));
  });

  it('differs when castling rights differ', () => {
    const all = parseFen('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
    const fewer = parseFen('r3k2r/8/8/8/8/8/8/R3K2R w KQk - 0 1');
    expect(positionKey(all)).not.toBe(positionKey(fewer));
  });

  it('ignores an en passant square nobody can use', () => {
    const afterE4 = applyMove(createInitialState(), {
      from: sq('e2'),
      to: sq('e4'),
    });
    expect(afterE4.enPassantTarget).not.toBeNull();
    expect(positionKey(afterE4)).toBe(
      positionKey({ ...afterE4, enPassantTarget: null })
    );
  });

  it('keeps an en passant square that can be used', () => {
    const usable = parseFen('4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1');
    const none = parseFen('4k3/8/8/3pP3/8/8/8/4K3 w - - 0 1');
    expect(positionKey(usable)).not.toBe(positionKey(none));
  });
});