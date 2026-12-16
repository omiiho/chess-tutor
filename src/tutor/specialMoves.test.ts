import { describe, it, expect } from 'vitest';
import {
  algebraicToSquare,
  createInitialState,
  squareToAlgebraic,
} from '../engine/board';
import { getMovesFrom } from '../engine/moves';
import { parseFen } from '../engine/fen';
import type { GameState } from '../engine/types';
import { describeSpecialMoves } from './specialMoves';

const sq = algebraicToSquare;

const notesFor = (state: GameState, from: string) =>
  describeSpecialMoves(state, sq(from), getMovesFrom(state, sq(from)));

describe('describeSpecialMoves', () => {
  it('announces both castling moves', () => {
    const notes = notesFor(parseFen('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1'), 'e1');
    expect(notes.map((n) => n.kind)).toEqual(['castling', 'castling']);
    expect(notes.map((n) => squareToAlgebraic(n.to)).sort()).toEqual(['c1', 'g1']);
  });

  it('mentions where the rook goes', () => {
    const notes = notesFor(parseFen('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1'), 'e1');
    const kingSide = notes.find((n) => squareToAlgebraic(n.to) === 'g1');
    expect(kingSide?.text).toContain('rook on h1');
    expect(kingSide?.text).toContain('lands on f1');
  });

  it('says nothing when castling is not allowed', () => {
    const notes = notesFor(parseFen('r3k2r/8/8/8/8/8/8/R3K2R w kq - 0 1'), 'e1');
    expect(notes).toEqual([]);
  });

  it('announces en passant and names the pawn that will be captured', () => {
    const notes = notesFor(parseFen('4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1'), 'e5');
    expect(notes).toHaveLength(1);
    expect(notes[0].kind).toBe('en-passant');
    expect(squareToAlgebraic(notes[0].to)).toBe('d6');
    expect(notes[0].text).toContain('pawn on d5');
  });

  it('does not call an ordinary pawn capture en passant', () => {
    const notes = notesFor(parseFen('4k3/8/8/3p4/4P3/8/8/4K3 w - - 0 1'), 'e4');
    expect(notes).toEqual([]);
  });

  it('announces promotion once, even with a capture available', () => {
    const notes = notesFor(parseFen('1n2k3/P7/8/8/8/8/8/4K3 w - - 0 1'), 'a7');
    expect(notes).toHaveLength(1);
    expect(notes[0].kind).toBe('promotion');
  });

  it('says nothing for ordinary moves', () => {
    expect(notesFor(createInitialState(), 'e2')).toEqual([]);
    expect(notesFor(createInitialState(), 'g1')).toEqual([]);
  });
});