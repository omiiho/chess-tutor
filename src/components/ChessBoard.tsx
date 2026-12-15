import type { Board, PieceType } from '../engine/types';
import { squareToAlgebraic } from '../engine/board';
import './ChessBoard.css';

// Solid glyphs for both colors. CSS colors them white or black.
const PIECE_SYMBOLS: Record<PieceType, string> = {
  king: '♚',
  queen: '♛',
  rook: '♜',
  bishop: '♝',
  knight: '♞',
  pawn: '♟',
};

// Tells Mac/iPhone to draw the symbol as plain text, not as an emoji.
const TEXT_STYLE = '\uFE0E';

interface ChessBoardProps {
  board: Board;
}

export default function ChessBoard({ board }: ChessBoardProps) {
  return (
    <div className="board">
      {board.map((rowPieces, row) =>
        rowPieces.map((piece, col) => {
          const isLight = (row + col) % 2 === 0;
          const name = squareToAlgebraic({ row, col });

          return (
            <div
              key={name}
              className={`square ${isLight ? 'light' : 'dark'}`}
              data-square={name}
            >
              {col === 0 && <span className="coord rank">{8 - row}</span>}
              {row === 7 && <span className="coord file">{'abcdefgh'[col]}</span>}

              {piece && (
                <span className={`piece ${piece.color}`}>
                  {PIECE_SYMBOLS[piece.type] + TEXT_STYLE}
                </span>
              )}
            </div>
          );
        })
      )}
    </div>
  );
}