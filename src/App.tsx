import { createInitialState } from './engine/board';
import ChessBoard from './components/ChessBoard';
import './App.css';

function App() {
  const game = createInitialState();

  return (
    <main className="app">
      <h1>Chess Tutor</h1>
      <ChessBoard board={game.board} />
    </main>
  );
}

export default App;