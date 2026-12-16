import type { Board, Color, GameState, Piece, Square } from './types';
import { squareToAlgebraic, squaresEqual } from './board';
import { applyMove } from './game';
import { findAttackers, findKing, isSquareAttacked } from './attacks';
import { getMovesFrom, getPseudoLegalMovesFrom } from './moves';

// A short label for each kind of reason, so other code (the tutor, tests)
// can react to the TYPE of mistake without parsing sentences.
export type ReasonCode =
  | 'no-piece'
  | 'not-your-turn'
  | 'same-square'
  | 'own-piece'
  | 'wrong-direction'
  | 'blocked'
  | 'no-capture'
  | 'castling'
  | 'in-check'
  | 'pinned'
  | 'king-into-attack';

export interface Explanation {
  code: ReasonCode;
  text: string;
  // The square of the piece responsible (the blocker, the pinner or the
  // attacker), so the board can highlight it. Not every reason has one.
  culprit?: Square;
}

const name = squareToAlgebraic;
const other = (color: Color): Color => (color === 'white' ? 'black' : 'white');
const wrong = (text: string): Explanation => ({ code: 'wrong-direction', text });

// "your pawn on d2" or "the enemy rook on e8", from the mover's point of view.
function describePiece(board: Board, square: Square, viewer: Color): string {
  const piece = board[square.row][square.col];
  if (!piece) return `the empty square ${name(square)}`;
  const owner = piece.color === viewer ? 'your' : 'the enemy';
  return `${owner} ${piece.type} on ${name(square)}`;
}

// Walks from `from` toward `to` (along a row, column or diagonal) and returns
// the first occupied square on the way, not counting `to` itself.
function firstBlocker(board: Board, from: Square, to: Square): Square | null {
  const stepRow = Math.sign(to.row - from.row);
  const stepCol = Math.sign(to.col - from.col);
  let row = from.row + stepRow;
  let col = from.col + stepCol;

  while (row !== to.row || col !== to.col) {
    if (board[row][col] !== null) return { row, col };
    row += stepRow;
    col += stepCol;
  }
  return null;
}

function isCastlingAttempt(piece: Piece, from: Square, to: Square): boolean {
  const homeRow = piece.color === 'white' ? 7 : 0;
  return (
    piece.type === 'king' &&
    from.row === homeRow &&
    from.col === 4 &&
    to.row === homeRow &&
    Math.abs(to.col - from.col) === 2
  );
}

// ---------- Castling ----------

function explainCastling(
  state: GameState,
  from: Square,
  to: Square,
  piece: Piece
): Explanation {
  const { board, castling } = state;
  const color = piece.color;
  const enemy = other(color);
  const row = from.row;
  const kingSide = to.col > from.col;
  const side = kingSide ? 'king side' : 'queen side';
  const fail = (text: string, culprit?: Square): Explanation => ({
    code: 'castling',
    text: `You can't castle ${side}: ${text}`,
    culprit,
  });

  // 1. Neither the king nor that rook may have moved.
  const hasRight =
    color === 'white'
      ? kingSide
        ? castling.whiteKingSide
        : castling.whiteQueenSide
      : kingSide
        ? castling.blackKingSide
        : castling.blackQueenSide;
  const rook = board[row][kingSide ? 7 : 0];
  const rookThere = rook !== null && rook.type === 'rook' && rook.color === color;
  if (!hasRight || !rookThere) {
    return fail(
      'your king or that rook has already moved (or the rook was captured). Castling is only allowed if neither has ever moved.'
    );
  }

  // 2. Every square between the king and the rook must be empty.
  const between = kingSide ? [5, 6] : [1, 2, 3];
  const blockerCol = between.find((col) => board[row][col] !== null);
  if (blockerCol !== undefined) {
    const blockerSquare = { row, col: blockerCol };
    const blocker = describePiece(board, blockerSquare, color);
    return fail(
      `${blocker} is in the way. Every square between the king and the rook must be empty.`,
      blockerSquare
    );
  }

  // 3. No castling out of check.
  if (isSquareAttacked(board, from, enemy)) {
    return fail(
      'your king is in check. You can never castle out of check.',
      findAttackers(board, from, enemy)[0]
    );
  }

  // 4. The king may not cross an attacked square...
  const crossing = { row, col: kingSide ? 5 : 3 };
  if (isSquareAttacked(board, crossing, enemy)) {
    return fail(
      `your king would pass through ${name(crossing)}, which is under attack.`,
      findAttackers(board, crossing, enemy)[0]
    );
  }

  // 5. ...or land on one.
  if (isSquareAttacked(board, to, enemy)) {
    return fail(
      `your king would land on ${name(to)}, which is under attack.`,
      findAttackers(board, to, enemy)[0]
    );
  }

  return fail('the conditions for castling are not met.');
}

// ---------- The move follows the piece's rules, but exposes the king ----------

function explainKingDanger(
  state: GameState,
  from: Square,
  to: Square,
  piece: Piece
): Explanation {
  const enemy = other(piece.color);

  // Play the move on a copy and see who would attack the king afterwards.
  const after = applyMove(state, { from, to });
  const kingAfter = findKing(after.board, piece.color);
  const attackersAfter = kingAfter
    ? findAttackers(after.board, kingAfter, enemy)
    : [];
  const attackerSquare: Square | undefined = attackersAfter[0];
  const attacker = attackerSquare
    ? describePiece(after.board, attackerSquare, piece.color)
    : 'an enemy piece';

  // The king itself: it may never move into attack.
  if (piece.type === 'king') {
    if (state.board[to.row][to.col] !== null) {
      return {
        code: 'king-into-attack',
        text: `Your king can't capture on ${name(to)}: that piece is protected, and ${attacker} would attack your king there.`,
        culprit: attackerSquare,
      };
    }
    return {
      code: 'king-into-attack',
      text: `Your king can't move to ${name(to)}: ${attacker} would attack it there. A king may never move into check.`,
      culprit: attackerSquare,
    };
  }

  // Already in check, and this move does not fix it.
  const kingNow = findKing(state.board, piece.color);
  const checkers = kingNow ? findAttackers(state.board, kingNow, enemy) : [];
  if (checkers.length >= 2) {
    return {
      code: 'in-check',
      text: 'Your king is in check from two pieces at once (a double check). Only moving the king can get out of it.',
      culprit: checkers[0],
    };
  }
  if (checkers.length === 1) {
    const checker = describePiece(state.board, checkers[0], piece.color);
    return {
      code: 'in-check',
      text: `Your king is in check from ${checker}, and this move doesn't deal with it. You must move your king, block the attack, or capture the attacker.`,
      culprit: checkers[0],
    };
  }

  // Not in check now, so this piece must be shielding the king: a pin.
  return {
    code: 'pinned',
    text: `Your ${piece.type} is pinned: if it moves, ${attacker} would attack your king.`,
    culprit: attackerSquare,
  };
}

// ---------- The move breaks the piece's own movement rules ----------

function explainPawn(
  state: GameState,
  from: Square,
  to: Square,
  piece: Piece
): Explanation {
  const { board } = state;
  const forward = piece.color === 'white' ? -1 : 1;
  const startRow = piece.color === 'white' ? 6 : 1;
  const steps = (to.row - from.row) * forward; // positive = toward the enemy
  const sideways = to.col - from.col;

  if (steps < 0) return wrong('Pawns can never move backward.');
  if (steps === 0) return wrong("Pawns can't move sideways.");

  if (sideways === 0) {
    if (steps === 2 && from.row !== startRow) {
      return wrong(
        'A pawn can move two squares only on its first move. After that it moves one square at a time.'
      );
    }
    if (steps > 2) {
      return wrong(
        'A pawn moves one square at a time (or two on its very first move).'
      );
    }
    // One or two squares straight ahead, but something is in the way.
    const blocker = firstBlocker(board, from, to) ?? to;
    return {
      code: 'blocked',
      text: `A pawn can't move straight ahead when something is in the way: ${describePiece(board, blocker, piece.color)} blocks it. Pawns capture only diagonally.`,
      culprit: blocker,
    };
  }

  if (Math.abs(sideways) === 1 && steps === 1) {
    return {
      code: 'no-capture',
      text: `A pawn can move diagonally only to capture, and there is nothing to capture on ${name(to)}. (The one exception is en passant.)`,
    };
  }

  return wrong('A pawn moves straight forward, and captures one square diagonally forward.');
}

function explainMovement(
  state: GameState,
  from: Square,
  to: Square,
  piece: Piece
): Explanation {
  const { board } = state;
  const dRow = to.row - from.row;
  const dCol = to.col - from.col;
  const straight = dRow === 0 || dCol === 0;
  const diagonal = Math.abs(dRow) === Math.abs(dCol);

  if (piece.type === 'pawn') return explainPawn(state, from, to, piece);

  if (piece.type === 'knight') {
    return wrong(
      'A knight moves in an L shape: two squares in one direction, then one square to the side. It can jump over other pieces.'
    );
  }

  if (piece.type === 'king') {
    return wrong(
      'A king moves only one square at a time, in any direction. (The one exception is castling.)'
    );
  }

  if (piece.type === 'bishop' && !diagonal) {
    return wrong('A bishop moves only diagonally.');
  }
  if (piece.type === 'rook' && !straight) {
    return wrong('A rook moves only in straight lines: along a row or a column.');
  }
  if (piece.type === 'queen' && !straight && !diagonal) {
    return wrong(
      'A queen moves in a straight line: along a row, a column or a diagonal.'
    );
  }

  // The direction is fine, so something must be in the way.
  const blocker = firstBlocker(board, from, to);
  if (blocker) {
    return {
      code: 'blocked',
      text: `The ${piece.type}'s path is blocked by ${describePiece(board, blocker, piece.color)}. Only a knight can jump over other pieces.`,
      culprit: blocker,
    };
  }

  return wrong(`A ${piece.type} can't move from ${name(from)} to ${name(to)}.`);
}

// ---------- The public function ----------

// Returns null if the move is legal. Otherwise returns the reason it is not.
export function explainIllegalMove(
  state: GameState,
  from: Square,
  to: Square
): Explanation | null {
  const piece = state.board[from.row][from.col];
  if (!piece) {
    return { code: 'no-piece', text: `There is no piece on ${name(from)}.` };
  }
  if (piece.color !== state.turn) {
    return {
      code: 'not-your-turn',
      text: `It is ${state.turn}'s turn, but that piece is ${piece.color}.`,
    };
  }
  if (squaresEqual(from, to)) {
    return { code: 'same-square', text: 'A piece has to move to a different square.' };
  }

  // 1. Legal? Then there is nothing to explain.
  if (getMovesFrom(state, from).some((sq) => squaresEqual(sq, to))) return null;

  // 2. A failed castling attempt has its own explanations.
  if (isCastlingAttempt(piece, from, to)) {
    return explainCastling(state, from, to, piece);
  }

  // 3. Landing on your own piece.
  const target = state.board[to.row][to.col];
  if (target !== null && target.color === piece.color) {
    return {
      code: 'own-piece',
      text: `You can't move onto your own ${target.type} on ${name(to)}.`,
    };
  }

  // 4. If the piece moves that way, the problem must be king safety.
  const followsMovementRules = getPseudoLegalMovesFrom(state, from).some((sq) =>
    squaresEqual(sq, to)
  );
  if (followsMovementRules) return explainKingDanger(state, from, to, piece);

  // 5. Otherwise the piece simply can't move like that.
  return explainMovement(state, from, to, piece);
}