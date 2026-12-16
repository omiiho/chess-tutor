import { useState } from 'react';
import type { Move, PieceType, Square } from './engine/types';
import { squaresEqual } from './engine/board';
import {
  PROMOTION_PIECES,
  getMovesFrom,
  isLegalMove,
  isPromotionMove,
} from './engine/moves';
import { explainIllegalMove } from './engine/explain';
import { findKing } from './engine/attacks';
import { getStatus, isGameOver } from './engine/status';
import { currentState, newHistory, playMove } from './engine/history';
import { describeSpecialMoves } from './tutor/specialMoves';
import { PIECE_SYMBOLS, TEXT_STYLE } from './components/pieces';
import ChessBoard from './components/ChessBoard';
import MoveList from './components/MoveList';
import TutorPanel from './components/TutorPanel';
import './App.css';

function App() {
  const [history, setHistory] = useState(newHistory);
  const [selected, setSelected] = useState<Square | null>(null);
  const [message, setMessage] = useState('');
  // The piece responsible for the last refused move (to highlight it).
  const [culprit, setCulprit] = useState<Square | null>(null);
  // A pawn move that is waiting for the player to choose a promotion piece.
  const [pendingPromotion, setPendingPromotion] = useState<Move | null>(null);

  // `history` is the single source of truth. The current position and
  // everything below are worked out fresh from it on every draw.
  const game = currentState(history);
  const status = getStatus(
    game,
    history.map((entry) => entry.state)
  );
  const gameOver = isGameOver(status);
  const targets = selected ? getMovesFrom(game, selected) : [];
  const selectedPiece = selected
    ? game.board[selected.row][selected.col]
    : null;
  const specialMoves = selected
    ? describeSpecialMoves(game, selected, targets)
    : [];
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
  if (status === 'insufficient-material') {
    statusText = 'Draw: neither side has enough pieces to checkmate.';
  }
  if (status === 'fifty-move') {
    statusText = 'Draw: 50 moves without a capture or pawn move.';
  }
  if (status === 'repetition') {
    statusText = 'Draw: the same position has happened three times.';
  }

  const checkHint =
    status === 'check'
      ? 'Your king is under attack. You must move it, block the attack, or capture the attacker.'
      : '';

  function clearMessage() {
    setMessage('');
    setCulprit(null);
  }

  // Select one of your pieces. If it is stuck, say so right away.
  function selectPiece(square: Square) {
    const piece = game.board[square.row][square.col];
    setSelected(square);
    setCulprit(null);
    setMessage(
      piece && getMovesFrom(game, square).length === 0
        ? `This ${piece.type} has no legal moves right now. Try another piece.`
        : ''
    );
  }

  function handleSquareClick(square: Square) {
    // Ignore the board while the game is over or a promotion is pending.
    if (gameOver || pendingPromotion) return;

    const piece = game.board[square.row][square.col];
    const isOwnPiece = piece !== null && piece.color === game.turn;

    // Nothing selected yet: only your own pieces can be picked up.
    if (selected === null) {
      if (isOwnPiece) {
        selectPiece(square);
      } else if (piece) {
        setMessage(
          "That's your opponent's piece. Click one of your own pieces to move it."
        );
      } else {
        setMessage('Click one of your own pieces to select it.');
      }
      return;
    }

    // Clicking the selected square again cancels the selection.
    if (squaresEqual(selected, square)) {
      setSelected(null);
      clearMessage();
      return;
    }

    // Clicking another one of your pieces switches the selection.
    if (isOwnPiece) {
      selectPiece(square);
      return;
    }

    // Otherwise it's a move attempt. Ask the engine if it's allowed.
    const move = { from: selected, to: square };
    if (isLegalMove(game, move)) {
      // A pawn reaching the last row needs the player to pick a piece first.
      if (isPromotionMove(game, selected, square)) {
        setPendingPromotion(move);
        clearMessage();
        return;
      }
      setHistory(playMove(history, move));
      setSelected(null);
      clearMessage();
    } else {
      // Not allowed: ask the engine WHY, show the answer and mark the culprit.
      const reason = explainIllegalMove(game, selected, square);
      setMessage(reason ? reason.text : "That move isn't allowed.");
      setCulprit(reason?.culprit ?? null);
    }
  }

  function handlePromote(type: PieceType) {
    if (!pendingPromotion) return;
    setHistory(playMove(history, { ...pendingPromotion, promotion: type }));
    setPendingPromotion(null);
    setSelected(null);
    clearMessage();
  }

  // Going back one move is just dropping the last history entry.
  function handleUndo() {
    if (history.length <= 1) return;
    setHistory(history.slice(0, -1));
    setSelected(null);
    clearMessage();
    setPendingPromotion(null);
  }

  function handleNewGame() {
    setHistory(newHistory());
    setSelected(null);
    clearMessage();
    setPendingPromotion(null);
  }

  return (
    <main className="app">
      <h1>Chess Tutor</h1>
      <p className="turn">{statusText}</p>
      <p className="message">{message || checkHint}</p>

      <div className="layout">
        <ChessBoard
          board={game.board}
          selected={selected}
          targets={targets}
          specialSquares={specialMoves.map((note) => note.to)}
          checkSquare={checkSquare}
          culprit={culprit}
          onSquareClick={handleSquareClick}
        />
        <aside className="sidebar">
          <TutorPanel piece={selectedPiece} specialMoves={specialMoves} />
          <MoveList history={history} />
        </aside>
      </div>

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

      <div className="buttons">
        <button
          className="secondary"
          onClick={handleUndo}
          disabled={history.length <= 1}
        >
          Undo
        </button>
        <button onClick={handleNewGame}>New game</button>
      </div>
    </main>
  );
}

export default App;