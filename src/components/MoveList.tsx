import type { HistoryEntry } from '../engine/history';
import './MoveList.css';

interface MoveListProps {
  history: HistoryEntry[];
}

export default function MoveList({ history }: MoveListProps) {
  // history[0] is the starting position, so the first move is history[1].
  // Moves come in pairs: White's move, then Black's.
  const rows: { number: number; white: string; black: string }[] = [];
  for (let i = 1; i < history.length; i += 2) {
    rows.push({
      number: (i + 1) / 2,
      white: history[i].san,
      black: history[i + 1]?.san ?? '',
    });
  }

  return (
    <div className="move-list">
      <h2>Moves</h2>
      {rows.length === 0 ? (
        <p className="empty">No moves yet.</p>
      ) : (
        <ol>
          {rows.map((row) => (
            <li key={row.number}>
              <span className="num">{row.number}.</span>
              <span>{row.white}</span>
              <span>{row.black}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}