import { useState } from 'react';
import type { Square } from './engine/types';
import { createInitialState, squaresEqual } from './engine/board';
import { applyMove } from './engine/game';
import ChessBoard from './components/ChessBoard';
import './App.css';

function App() {
  const [game, setGame] = useState(createInitialState);
  const [selected, setSelected] = useState<Square | null>(null);

  function handleSquareClick(square: Square) {
    const piece = game.board[square.row][square.col];
    const isOwnPiece = piece !== null && piece.color === game.turn;

    // Nothing selected yet: only your own pieces can be picked up.
    if (selected === null) {
      if (isOwnPiece) setSelected(square);
      return;
    }

    // Clicking the selected square again cancels the selection.
    if (squaresEqual(selected, square)) {
      setSelected(null);
      return;
    }

    // Clicking another one of your pieces switches the selection.
    if (isOwnPiece) {
      setSelected(square);
      return;
    }

    // Otherwise, treat it as a move (no rules checked yet).
    setGame(applyMove(game, { from: selected, to: square }));
    setSelected(null);
  }

  function handleNewGame() {
    setGame(createInitialState());
    setSelected(null);
  }

  return (
    <main className="app">
      <h1>Chess Tutor</h1>
      <p className="turn">
        {game.turn === 'white' ? 'White' : 'Black'} to move
      </p>
      <ChessBoard
        board={game.board}
        selected={selected}
        onSquareClick={handleSquareClick}
      />
      <button onClick={handleNewGame}>New game</button>
    </main>
  );
}

export default App;