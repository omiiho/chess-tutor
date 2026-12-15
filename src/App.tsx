import { useState } from 'react';
import type { Square } from './engine/types';
import {
  createInitialState,
  squareToAlgebraic,
  squaresEqual,
} from './engine/board';
import { applyMove } from './engine/game';
import { getMovesFrom, isLegalMove } from './engine/moves';
import ChessBoard from './components/ChessBoard';
import './App.css';

function App() {
  const [game, setGame] = useState(createInitialState);
  const [selected, setSelected] = useState<Square | null>(null);
  const [message, setMessage] = useState('');

  // Squares to mark with dots: everywhere the selected piece can go.
  const targets = selected ? getMovesFrom(game, selected) : [];

  function handleSquareClick(square: Square) {
    const piece = game.board[square.row][square.col];
    const isOwnPiece = piece !== null && piece.color === game.turn;

    // Nothing selected yet: only your own pieces can be picked up.
    if (selected === null) {
      if (isOwnPiece) {
        setSelected(square);
        setMessage('');
      }
      return;
    }

    // Clicking the selected square again cancels the selection.
    if (squaresEqual(selected, square)) {
      setSelected(null);
      setMessage('');
      return;
    }

    // Clicking another one of your pieces switches the selection.
    if (isOwnPiece) {
      setSelected(square);
      setMessage('');
      return;
    }

    // Otherwise it's a move attempt. Ask the engine if it's allowed.
    const move = { from: selected, to: square };
    if (isLegalMove(game, move)) {
      setGame(applyMove(game, move));
      setSelected(null);
      setMessage('');
    } else {
      const mover = game.board[selected.row][selected.col];
      setMessage(`A ${mover?.type} can't move to ${squareToAlgebraic(square)}.`);
    }
  }

  function handleNewGame() {
    setGame(createInitialState());
    setSelected(null);
    setMessage('');
  }

  return (
    <main className="app">
      <h1>Chess Tutor</h1>
      <p className="turn">
        {game.turn === 'white' ? 'White' : 'Black'} to move
      </p>
      <p className="message">{message}</p>
      <ChessBoard
        board={game.board}
        selected={selected}
        targets={targets}
        onSquareClick={handleSquareClick}
      />
      <button onClick={handleNewGame}>New game</button>
    </main>
  );
}

export default App;