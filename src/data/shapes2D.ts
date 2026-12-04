import type { Vec2 } from '../math/linalg';

/** Asymmetric letter "J" inside the unit square — reveals flips and shears. */
export const LETTER_J_VERTICES: Vec2[] = [
  [0.24, 0.88],
  [0.84, 0.88],
  [0.84, 0.74],
  [0.64, 0.74],
  [0.64, 0.25],
  [0.53, 0.13],
  [0.27, 0.13],
  [0.17, 0.25],
  [0.17, 0.44],
  [0.32, 0.44],
  [0.32, 0.28],
  [0.49, 0.28],
  [0.49, 0.74],
  [0.24, 0.74],
];

export const UNIT_SQUARE_VERTICES: Vec2[] = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
];
