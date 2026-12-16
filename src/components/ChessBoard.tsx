import type { Board, Square } from '../engine/types';
import { squareToAlgebraic, squaresEqual } from '../engine/board';
import { PIECE_SYMBOLS, TEXT_STYLE } from './pieces';
import './ChessBoard.css';

interface ChessBoardProps {
  board: Board;
  selected: Square | null;
  targets: Square[]; // squares the selected piece can move to
  specialSquares: Square[]; // targets that are castling / en passant / promotion
  checkSquare: Square | null; // the king that is in check, if any
  culprit: Square | null; // the piece responsible for a refused move
  onSquareClick: (square: Square) => void;
}

export default function ChessBoard({
  board,
  selected,
  targets,
  specialSquares,
  checkSquare,
  culprit,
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
          const isSpecial = specialSquares.some((t) => squaresEqual(t, square));
          const isCheck = checkSquare !== null && squaresEqual(checkSquare, square);
          const isCulprit = culprit !== null && squaresEqual(culprit, square);
          const name = squareToAlgebraic(square);

          const classes = ['square', isLight ? 'light' : 'dark'];
          if (isSelected) classes.push('selected');
          if (isTarget) classes.push('target');
          if (isTarget && piece) classes.push('capture');
          if (isTarget && isSpecial) classes.push('special');
          if (isCheck) classes.push('in-check');
          if (isCulprit) classes.push('culprit');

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