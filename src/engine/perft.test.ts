import { describe, it, expect } from 'vitest';
import { createInitialState } from './board';
import { parseFen } from './fen';
import { perft } from './perft';

// Published perft counts (chessprogramming.org/Perft_Results). Chess
// programmers use these positions to prove a move generator is correct.
const POSITIONS = [
  {
    name: 'Kiwipete: castling, en passant, pins and captures everywhere',
    fen: 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1',
    counts: [48, 2039, 97862],
  },
  {
    name: 'Position 3: en passant and discovered checks',
    fen: '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1',
    counts: [14, 191, 2812, 43238],
  },
  {
    name: 'Position 4: promotions and castling',
    fen: 'r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1',
    counts: [6, 264, 9467],
  },
];

describe('perft from the starting position', () => {
  it('depth 5 = 4865609 (includes en passant captures and checkmates)', { timeout: 120_000 }, () => {
    expect(perft(createInitialState(), 5)).toBe(4865609);
  });
});

for (const { name, fen, counts } of POSITIONS) {
  describe(name, () => {
    counts.forEach((expected, index) => {
      const depth = index + 1;
      it(`perft depth ${depth} = ${expected}`, { timeout: 60_000 }, () => {
        expect(perft(parseFen(fen), depth)).toBe(expected);
      });
    });
  });
}