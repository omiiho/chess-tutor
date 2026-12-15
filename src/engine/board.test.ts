import { describe, it, expect } from 'vitest';
import {
  createInitialBoard,
  squareToAlgebraic,
  algebraicToSquare,
  isInside,
} from './board';

describe('initial board', () => {
  const board = createInitialBoard();

  it('places white king on e1', () => {
    const sq = algebraicToSquare('e1');
    expect(board[sq.row][sq.col]).toEqual({ type: 'king', color: 'white' });
  });

  it('places black queen on d8', () => {
    const sq = algebraicToSquare('d8');
    expect(board[sq.row][sq.col]).toEqual({ type: 'queen', color: 'black' });
  });

  it('has 32 pieces total', () => {
    expect(board.flat().filter(Boolean)).toHaveLength(32);
  });

  it('leaves the middle four ranks empty', () => {
    for (let row = 2; row <= 5; row++) {
      expect(board[row].every((sq) => sq === null)).toBe(true);
    }
  });
});

describe('notation helpers', () => {
  it('round-trips every square', () => {
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const name = squareToAlgebraic({ row, col });
        expect(algebraicToSquare(name)).toEqual({ row, col });
      }
    }
  });

  it('detects out-of-bounds squares', () => {
    expect(isInside({ row: -1, col: 0 })).toBe(false);
    expect(isInside({ row: 7, col: 8 })).toBe(false);
    expect(isInside({ row: 0, col: 0 })).toBe(true);
  });
});