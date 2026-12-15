// A direction is [row change, column change].
// Row 0 is the top of the screen, so "up" means row - 1.
export type Direction = [number, number];

export const ROOK_DIRECTIONS: Direction[] = [
  [-1, 0], // up
  [1, 0],  // down
  [0, -1], // left
  [0, 1],  // right
];

export const BISHOP_DIRECTIONS: Direction[] = [
  [-1, -1], // up-left
  [-1, 1],  // up-right
  [1, -1],  // down-left
  [1, 1],   // down-right
];

// Queens slide in all 8 directions. Kings step 1 square in all 8.
export const ALL_DIRECTIONS: Direction[] = [
  ...ROOK_DIRECTIONS,
  ...BISHOP_DIRECTIONS,
];

// The knight's "L": 2 squares one way, 1 square the other.
export const KNIGHT_JUMPS: Direction[] = [
  [-2, -1], [-2, 1], [-1, -2], [-1, 2],
  [1, -2], [1, 2], [2, -1], [2, 1],
];