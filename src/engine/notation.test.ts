import { describe, it, expect } from 'vitest';
import { algebraicToSquare, createInitialState } from './board';
import { parseFen } from './fen';
import { newHistory, playMove } from './history';
import { toSan } from './notation';
import type { Move, PieceType } from './types';

const sq = algebraicToSquare;

const move = (from: string, to: string, promotion?: PieceType): Move =>
  promotion
    ? { from: sq(from), to: sq(to), promotion }
    : { from: sq(from), to: sq(to) };

// The notation for a move played from a position given as a FEN string.
const san = (fen: string, from: string, to: string, promotion?: PieceType) =>
  toSan(parseFen(fen), move(from, to, promotion));

describe('toSan', () => {
  it('writes a pawn move as just the square', () => {
    expect(toSan(createInitialState(), move('e2', 'e4'))).toBe('e4');
  });

  it('writes a piece move with its letter', () => {
    expect(toSan(createInitialState(), move('g1', 'f3'))).toBe('Nf3');
  });

  it('writes a pawn capture starting with the pawn\'s file', () => {
    const afterE4D5 =
      'rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 2';
    expect(san(afterE4D5, 'e4', 'd5')).toBe('exd5');
  });

  it('writes a piece capture with x', () => {
    expect(san('4k3/8/8/4p3/8/5N2/8/4K3 w - - 0 1', 'f3', 'e5')).toBe('Nxe5');
  });

  it('writes castling as O-O and O-O-O', () => {
    const FULL = 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1';
    expect(san(FULL, 'e1', 'g1')).toBe('O-O');
    expect(san(FULL, 'e1', 'c1')).toBe('O-O-O');
  });

  it('writes promotion with = and the new piece', () => {
    const PROMO = '4k3/P7/8/8/8/8/8/4K3 w - - 0 1';
    expect(san(PROMO, 'a7', 'a8', 'knight')).toBe('a8=N');
    expect(san(PROMO, 'a7', 'a8', 'queen')).toBe('a8=Q+'); // gives check too
  });

  it('writes en passant like a normal pawn capture', () => {
    expect(san('4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1', 'e5', 'd6')).toBe('exd6');
  });

  it('says which knight moved when files differ', () => {
    const TWO_KNIGHTS = '4k3/8/8/8/8/5N2/8/1N2K3 w - - 0 1';
    expect(san(TWO_KNIGHTS, 'b1', 'd2')).toBe('Nbd2');
    expect(san(TWO_KNIGHTS, 'f3', 'd2')).toBe('Nfd2');
  });

  it('uses the rank when two rooks share a file', () => {
    const TWO_ROOKS = '4k3/8/8/R7/8/8/8/R3K3 w - - 0 1';
    expect(san(TWO_ROOKS, 'a1', 'a3')).toBe('R1a3');
    expect(san(TWO_ROOKS, 'a5', 'a3')).toBe('R5a3');
  });

  it('adds + for check', () => {
    expect(san('4k3/8/8/8/8/8/8/R3K3 w - - 0 1', 'a1', 'a8')).toBe('Ra8+');
  });
});

describe('history', () => {
  it('starts with one entry and no move', () => {
    const history = newHistory();
    expect(history).toHaveLength(1);
    expect(history[0].san).toBe('');
  });

  it('records the notation of each move', () => {
    let history = newHistory();
    history = playMove(history, move('e2', 'e4'));
    history = playMove(history, move('e7', 'e5'));
    history = playMove(history, move('g1', 'f3'));
    expect(history.map((entry) => entry.san)).toEqual(['', 'e4', 'e5', 'Nf3']);
  });

  it("marks fool's mate with #", () => {
    let history = newHistory();
    for (const [from, to] of [
      ['f2', 'f3'],
      ['e7', 'e5'],
      ['g2', 'g4'],
      ['d8', 'h4'],
    ]) {
      history = playMove(history, move(from, to));
    }
    expect(history[history.length - 1].san).toBe('Qh4#');
  });

  it('does not change the old history when a move is added', () => {
    const before = newHistory();
    playMove(before, move('e2', 'e4'));
    expect(before).toHaveLength(1);
  });
});