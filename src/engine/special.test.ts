import { describe, it, expect } from 'vitest';
import { algebraicToSquare, createInitialState } from './board';
import { applyMove } from './game';
import { getAllMoves, isLegalMove } from './moves';
import { parseFen, START_FEN } from './fen';
import { targetsOf } from './testUtils';
import type { GameState } from './types';

const sq = algebraicToSquare;
const names = (...list: string[]) => list.sort();

// Plays moves without checking legality: play(state, ['e2', 'e4'], ...)
function play(state: GameState, ...moves: [string, string][]): GameState {
  return moves.reduce(
    (s, [from, to]) => applyMove(s, { from: sq(from), to: sq(to) }),
    state
  );
}

const at = (state: GameState, name: string) => {
  const s = sq(name);
  return state.board[s.row][s.col];
};

// Both sides have both rooks and full castling rights.
const FULL = 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1';
const FULL_BLACK = 'r3k2r/8/8/8/8/8/8/R3K2R b KQkq - 0 1';

describe('parseFen', () => {
  it('reads the starting position', () => {
    expect(parseFen(START_FEN)).toEqual(createInitialState());
  });

  it('reads turn, castling rights and the en passant square', () => {
    const s = parseFen('r3k2r/8/8/8/4Pp2/8/8/R3K2R b Kq e3 0 1');
    expect(s.turn).toBe('black');
    expect(s.castling).toEqual({
      whiteKingSide: true,
      whiteQueenSide: false,
      blackKingSide: false,
      blackQueenSide: true,
    });
    expect(s.enPassantTarget).toEqual(sq('e3'));
  });
});

describe('promotion', () => {
  const PROMO = '4k3/P7/8/8/8/8/8/4K3 w - - 0 1';

  it('a pawn on the 7th rank can move to the last rank', () => {
    expect(targetsOf(parseFen(PROMO), 'a7')).toEqual(['a8']);
  });

  it('a promoting pawn can also capture', () => {
    const s = parseFen('1n2k3/P7/8/8/8/8/8/4K3 w - - 0 1');
    expect(targetsOf(s, 'a7')).toEqual(names('a8', 'b8'));
  });

  it('the move list has one move per promotion piece', () => {
    const promotions = getAllMoves(parseFen(PROMO))
      .filter((m) => m.promotion)
      .map((m) => m.promotion)
      .sort();
    expect(promotions).toEqual(['bishop', 'knight', 'queen', 'rook']);
  });

  it('replaces the pawn with the chosen piece', () => {
    const next = applyMove(parseFen(PROMO), {
      from: sq('a7'),
      to: sq('a8'),
      promotion: 'knight',
    });
    expect(at(next, 'a8')).toEqual({ type: 'knight', color: 'white' });
    expect(at(next, 'a7')).toBeNull();
  });

  it('promotes to a queen if no piece is chosen', () => {
    const next = applyMove(parseFen(PROMO), { from: sq('a7'), to: sq('a8') });
    expect(at(next, 'a8')).toEqual({ type: 'queen', color: 'white' });
  });

  it('works for black too', () => {
    const s = parseFen('4k3/8/8/8/8/8/p7/4K3 b - - 0 1');
    const next = applyMove(s, {
      from: sq('a2'),
      to: sq('a1'),
      promotion: 'rook',
    });
    expect(at(next, 'a1')).toEqual({ type: 'rook', color: 'black' });
  });

  it('rejects promoting to a king or a pawn', () => {
    const s = parseFen(PROMO);
    const move = { from: sq('a7'), to: sq('a8') };
    expect(isLegalMove(s, { ...move, promotion: 'queen' })).toBe(true);
    expect(isLegalMove(s, { ...move, promotion: 'king' })).toBe(false);
    expect(isLegalMove(s, { ...move, promotion: 'pawn' })).toBe(false);
  });
});

describe('en passant', () => {
  const EP = '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1';

  it('is available right after an enemy pawn advances two squares', () => {
    expect(targetsOf(parseFen(EP), 'e5')).toEqual(names('d6', 'e6'));
  });

  it('is not available without the en passant square', () => {
    const s = parseFen('4k3/8/8/3pP3/8/8/8/4K3 w - - 0 1');
    expect(targetsOf(s, 'e5')).toEqual(['e6']);
  });

  it('removes the captured pawn, which is not on the destination square', () => {
    const next = applyMove(parseFen(EP), { from: sq('e5'), to: sq('d6') });
    expect(at(next, 'd6')).toEqual({ type: 'pawn', color: 'white' });
    expect(at(next, 'd5')).toBeNull();
    expect(at(next, 'e5')).toBeNull();
  });

  it('is recorded after a two-square pawn move and cleared by the next move', () => {
    const afterE4 = play(createInitialState(), ['e2', 'e4']);
    expect(afterE4.enPassantTarget).toEqual(sq('e3'));
    const afterE5 = play(afterE4, ['e7', 'e5']);
    expect(afterE5.enPassantTarget).toEqual(sq('e6'));
    const afterKnight = play(afterE5, ['g1', 'f3']);
    expect(afterKnight.enPassantTarget).toBeNull();
  });

  it('works for black capturing a white pawn', () => {
    const s = play(parseFen('4k3/8/8/8/3p4/8/4P3/4K3 w - - 0 1'), ['e2', 'e4']);
    expect(targetsOf(s, 'd4')).toEqual(names('d3', 'e3'));
    const next = applyMove(s, { from: sq('d4'), to: sq('e3') });
    expect(at(next, 'e4')).toBeNull();
    expect(at(next, 'e3')).toEqual({ type: 'pawn', color: 'black' });
  });

  it('is illegal if it would expose your own king along the rank', () => {
    // Capturing on c6 would remove BOTH pawns from rank 5 and open the
    // black rook's line to the white king on a5.
    const s = parseFen('8/8/8/KPp4r/8/8/8/7k w - c6 0 1');
    expect(targetsOf(s, 'b5')).toEqual(['b6']);
  });
});

describe('castling', () => {
  it('White can castle on both sides when everything is clear', () => {
    expect(targetsOf(parseFen(FULL), 'e1')).toEqual(
      names('c1', 'd1', 'd2', 'e2', 'f1', 'f2', 'g1')
    );
  });

  it('Black can castle on both sides too', () => {
    expect(targetsOf(parseFen(FULL_BLACK), 'e8')).toEqual(
      names('c8', 'd7', 'd8', 'e7', 'f7', 'f8', 'g8')
    );
  });

  it('king side: the king goes to g1 and the rook to f1', () => {
    const next = applyMove(parseFen(FULL), { from: sq('e1'), to: sq('g1') });
    expect(at(next, 'g1')).toEqual({ type: 'king', color: 'white' });
    expect(at(next, 'f1')).toEqual({ type: 'rook', color: 'white' });
    expect(at(next, 'e1')).toBeNull();
    expect(at(next, 'h1')).toBeNull();
    expect(next.castling).toEqual({
      whiteKingSide: false,
      whiteQueenSide: false,
      blackKingSide: true,
      blackQueenSide: true,
    });
  });

  it('queen side: the king goes to c1 and the rook to d1', () => {
    const next = applyMove(parseFen(FULL), { from: sq('e1'), to: sq('c1') });
    expect(at(next, 'c1')).toEqual({ type: 'king', color: 'white' });
    expect(at(next, 'd1')).toEqual({ type: 'rook', color: 'white' });
    expect(at(next, 'a1')).toBeNull();
    expect(at(next, 'e1')).toBeNull();
  });

  it('is not allowed with a piece between the king and the rook', () => {
    const s = parseFen('r3k2r/8/8/8/8/8/8/RN2K2R w KQkq - 0 1');
    expect(targetsOf(s, 'e1')).toEqual(names('d1', 'd2', 'e2', 'f1', 'f2', 'g1'));
  });

  it('is not allowed out of check', () => {
    const s = parseFen('4r2k/8/8/8/8/8/8/R3K2R w KQ - 0 1');
    expect(targetsOf(s, 'e1')).toEqual(names('d1', 'd2', 'f1', 'f2'));
  });

  it('is not allowed through an attacked square', () => {
    // The black rook attacks f1, so the king cannot cross it to reach g1.
    const s = parseFen('5r1k/8/8/8/8/8/8/R3K2R w KQ - 0 1');
    expect(targetsOf(s, 'e1')).toEqual(names('c1', 'd1', 'd2', 'e2'));
  });

  it('is not allowed onto an attacked square', () => {
    const s = parseFen('6rk/8/8/8/8/8/8/R3K2R w KQ - 0 1');
    expect(targetsOf(s, 'e1')).toEqual(
      names('c1', 'd1', 'd2', 'e2', 'f1', 'f2')
    );
  });

  it('IS allowed when only the rook passes over an attacked b1', () => {
    const s = parseFen('1r5k/8/8/8/8/8/8/R3K3 w Q - 0 1');
    expect(targetsOf(s, 'e1')).toEqual(
      names('c1', 'd1', 'd2', 'e2', 'f1', 'f2')
    );
  });

  it('moving the king loses both rights', () => {
    const next = applyMove(parseFen(FULL), { from: sq('e1'), to: sq('e2') });
    expect(next.castling.whiteKingSide).toBe(false);
    expect(next.castling.whiteQueenSide).toBe(false);
    expect(next.castling.blackKingSide).toBe(true);
    expect(next.castling.blackQueenSide).toBe(true);
  });

  it('moving a rook loses the right on that side only', () => {
    const next = applyMove(parseFen(FULL), { from: sq('h1'), to: sq('g1') });
    expect(next.castling.whiteKingSide).toBe(false);
    expect(next.castling.whiteQueenSide).toBe(true);
  });

  it('the right stays lost even if the rook walks back', () => {
    const s = play(
      parseFen(FULL),
      ['h1', 'g1'],
      ['h8', 'g8'],
      ['g1', 'h1'],
      ['g8', 'h8']
    );
    expect(targetsOf(s, 'e1')).toEqual(
      names('c1', 'd1', 'd2', 'e2', 'f1', 'f2')
    );
  });

  it('capturing a rook on its home square removes that right', () => {
    const next = applyMove(parseFen(FULL), { from: sq('h1'), to: sq('h8') });
    expect(next.castling.blackKingSide).toBe(false);
    expect(next.castling.blackQueenSide).toBe(true);
  });
});