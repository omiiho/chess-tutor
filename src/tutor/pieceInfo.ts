import type { PieceType } from '../engine/types';

export interface PieceInfo {
  name: string;
  value: string; // the traditional point value, used to judge trades
  moves: string;
  tip: string;
}

export const PIECE_INFO: Record<PieceType, PieceInfo> = {
  pawn: {
    name: 'Pawn',
    value: '1 point',
    moves:
      'Moves one square straight forward, or two squares on its first move. It captures one square diagonally forward.',
    tip: "Pawns can't move backward and can't capture straight ahead. A pawn that reaches the far end of the board is promoted.",
  },
  knight: {
    name: 'Knight',
    value: '3 points',
    moves:
      'Moves in an L shape: two squares in one direction, then one square to the side. It is the only piece that can jump over other pieces.',
    tip: 'Knights are strongest near the center. In a corner they control very few squares.',
  },
  bishop: {
    name: 'Bishop',
    value: '3 points',
    moves:
      'Moves any number of squares diagonally. It cannot jump over pieces.',
    tip: 'A bishop stays on one color of square for the whole game. That is why each side has one light-squared and one dark-squared bishop.',
  },
  rook: {
    name: 'Rook',
    value: '5 points',
    moves:
      'Moves any number of squares in a straight line, along a row or a column. It cannot jump over pieces.',
    tip: 'Rooks get powerful once pawns move out of the way and lines open up. They also take part in castling.',
  },
  queen: {
    name: 'Queen',
    value: '9 points',
    moves:
      'Moves any number of squares in a straight line or diagonally. It combines a rook and a bishop.',
    tip: 'The queen is your strongest piece, so avoid bringing it out too early. Weaker pieces can chase it around.',
  },
  king: {
    name: 'King',
    value: 'priceless: lose it and you lose the game',
    moves:
      'Moves one square in any direction, but never onto a square attacked by an enemy piece.',
    tip: 'If your king is attacked and cannot escape, that is checkmate. The king can also castle once per game.',
  },
};