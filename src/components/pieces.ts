import type { PieceType } from '../engine/types';

// Solid glyphs for both colors. CSS colors them white or black.
export const PIECE_SYMBOLS: Record<PieceType, string> = {
  king: '♚',
  queen: '♛',
  rook: '♜',
  bishop: '♝',
  knight: '♞',
  pawn: '♟',
};

// Tells Mac/iPhone to draw the symbol as plain text, not as an emoji.
export const TEXT_STYLE = '\uFE0E';