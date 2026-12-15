import { useState } from 'react';
import type { Move, PieceType, Square } from './engine/types';
import {
  createInitialState,
  squareToAlgebraic,
  squaresEqual,
} from './engine/board';
import { applyMove } from './engine/game';
import {
  PROMOTION_PIECES,
  getMovesFrom,
  isLegalMove,
  isPromotionMove,
} from './engine/moves';
import { findKing } from './engine/attacks';
import { getStatus } from './engine/status';
import { PIECE_SYMBOLS, TEXT_STYLE } from './components/pieces';
import ChessBoard from './components/ChessBoard';
import './App.css';

function App() {
  const [game, setGame] = useState(createInitialState);
  const [selected, setSelected] = useState<Square | null>(null);
  const [message, setMessage] = useState('');
  // A pawn move that is waiting for the player to choose a promotion piece.
  const [pendingPromotion, setPendingPromotion] = useState<Move | null>(null);

  // Everything below is worked out fresh from `game` on every draw.
  const status = getStatus(game);
  const gameOver = status === 'checkmate' || status === 'stalemate';
  const targets = selected ? getMovesFrom(game, selected) : [];
  const checkSquare =
    status === 'check' || status === 'checkmate'
      ? findKing(game.board, game.turn)
      : null;

  const turnName = game.turn === 'white' ? 'White' : 'Black';
  const winnerName = game.turn === 'white' ? 'Black' : 'White';

  let statusText = `${turnName} to move`;
  if (status === 'check') statusText = `${turnName} is in check!`;
  if (status === 'checkmate') statusText = `Checkmate! ${winnerName} wins.`;
  if (status === 'stalemate') statusText = 'Stalemate: the game is a draw.';

  const checkHint =
    status === 'check'
      ? 'Your king is under attack. You must move it, block the attack, or capture the attacker.'
      : '';

  function handleSquareClick(square: Square) {
    // Ignore the board while the game is over or a promotion is pending.
    if (gameOver || pendingPromotion) return;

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
      // A pawn reaching the last row needs the player to pick a piece first.
      if (isPromotionMove(game, selected, square)) {
        setPendingPromotion(move);
        setMessage('');
        return;
      }
      setGame(applyMove(game, move));
      setSelected(null);
      setMessage('');
    } else {
      const mover = game.board[selected.row][selected.col];
      setMessage(`A ${mover?.type} can't move to ${squareToAlgebraic(square)}.`);
    }
  }

  function handlePromote(type: PieceType) {
    if (!pendingPromotion) return;
    setGame(applyMove(game, { ...pendingPromotion, promotion: type }));
    setPendingPromotion(null);
    setSelected(null);
    setMessage('');
  }

  function handleNewGame() {
    setGame(createInitialState());
    setSelected(null);
    setMessage('');
    setPendingPromotion(null);
  }

  return (
    <main className="app">
      <h1>Chess Tutor</h1>
      <p className="turn">{statusText}</p>
      <p className="message">{message || checkHint}</p>
      <ChessBoard
        board={game.board}
        selected={selected}
        targets={targets}
        checkSquare={checkSquare}
        onSquareClick={handleSquareClick}
      />

      {pendingPromotion && (
        <div className="promotion">
          <span>Promote your pawn to:</span>
          {PROMOTION_PIECES.map((type) => (
            <button
              key={type}
              className={`promo-button ${game.turn}`}
              title={type}
              onClick={() => handlePromote(type)}
            >
              {PIECE_SYMBOLS[type] + TEXT_STYLE}
            </button>
          ))}
          <button
            className="secondary"
            onClick={() => setPendingPromotion(null)}
          >
            Cancel
          </button>
        </div>
      )}

      <button onClick={handleNewGame}>New game</button>
    </main>
  );
}

export default App;