import type { Board, PieceType, Square } from '../engine/types';
import { squareToAlgebraic, squaresEqual } from '../engine/board';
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
  selected: Square | null;
  targets: Square[]; // squares the selected piece can move to
  checkSquare: Square | null; // the king that is in check, if any
  onSquareClick: (square: Square) => void;
}

export default function ChessBoard({
  board,
  selected,
  targets,
  checkSquare,
  onSquareClick,
}: ChessBoardProps) {
  return (
    <div className="board">
      {board.map((rowPieces, row) =>
        rowPieces.map((piece, col) => {
          const square = { row, col };
          const isLight = (row + col) % 2 === 0;
          const isSelected = selected !== null && squaresEqual(selected, square);
          const isTarget = targets.some((t) => squaresEqual(t, square));
          const isCheck = checkSquare !== null && squaresEqual(checkSquare, square);
          const name = squareToAlgebraic(square);

          const classes = ['square', isLight ? 'light' : 'dark'];
          if (isSelected) classes.push('selected');
          if (isTarget) classes.push('target');
          if (isTarget && piece) classes.push('capture');
          if (isCheck) classes.push('in-check');

          return (
            <div
              key={name}
              className={classes.join(' ')}
              data-square={name}
              onClick={() => onSquareClick(square)}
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