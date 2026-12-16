import type { Piece } from '../engine/types';
import { PIECE_INFO } from '../tutor/pieceInfo';
import type { SpecialMove } from '../tutor/specialMoves';
import { PIECE_SYMBOLS, TEXT_STYLE } from './pieces';
import './TutorPanel.css';

interface TutorPanelProps {
  piece: Piece | null; // the selected piece, if any
  specialMoves: SpecialMove[]; // special moves that piece can make right now
}

export default function TutorPanel({ piece, specialMoves }: TutorPanelProps) {
  if (piece === null) {
    return (
      <div className="tutor-panel">
        <h2>Tutor</h2>
        <p className="hint">
          Click one of your pieces to see how it moves. The goal of chess is
          to checkmate the enemy king: attack it so that it has no way to
          escape.
        </p>
      </div>
    );
  }

  const info = PIECE_INFO[piece.type];

  return (
    <div className="tutor-panel">
      <div className="tutor-title">
        <span className="tutor-symbol">
          {PIECE_SYMBOLS[piece.type] + TEXT_STYLE}
        </span>
        <h2>{info.name}</h2>
      </div>
      <p>
        <strong>Moves:</strong> {info.moves}
      </p>
      <p>
        <strong>Value:</strong> {info.value}
      </p>
      <p>
        <strong>Tip:</strong> {info.tip}
      </p>

      {specialMoves.map((note) => (
        <div className="callout" key={`${note.kind}-${note.to.row}-${note.to.col}`}>
          <h3>{note.title}</h3>
          <p>{note.text}</p>
        </div>
      ))}
    </div>
  );
}