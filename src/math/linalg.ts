export type Vec2 = [number, number];
export type Vec3 = [number, number, number];
export type Mat2 = [[number, number], [number, number]];
export type Mat3 = [
  [number, number, number],
  [number, number, number],
  [number, number, number]
];

export interface Complex {
  re: number;
  im: number;
}

export interface ComplexVec2 {
  re: Vec2;
  im: Vec2;
}

const EPS = 1e-9;

// ==========================================
// 2D Vector Operations
// ==========================================

export function add2(u: Vec2, v: Vec2): Vec2 {
  return [u[0] + v[0], u[1] + v[1]];
}

export function sub2(u: Vec2, v: Vec2): Vec2 {
  return [u[0] - v[0], u[1] - v[1]];
}

export function scale2(v: Vec2, s: number): Vec2 {
  return [v[0] * s, v[1] * s];
}

export function dot2(u: Vec2, v: Vec2): number {
  return u[0] * v[0] + u[1] * v[1];
}

export function norm2(v: Vec2): number {
  return Math.hypot(v[0], v[1]);
}

export function normalize2(v: Vec2): Vec2 {
  const n = norm2(v);
  if (n < EPS) return [0, 0];
  return [v[0] / n, v[1] / n];
}

// ==========================================
// 3D Vector Operations
// ==========================================

export function add3(u: Vec3, v: Vec3): Vec3 {
  return [u[0] + v[0], u[1] + v[1], u[2] + v[2]];
}

export function sub3(u: Vec3, v: Vec3): Vec3 {
  return [u[0] - v[0], u[1] - v[1], u[2] - v[2]];
}

export function scale3(v: Vec3, s: number): Vec3 {
  return [v[0] * s, v[1] * s, v[2] * s];
}

export function dot3(u: Vec3, v: Vec3): number {
  return u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
}

export function cross3(u: Vec3, v: Vec3): Vec3 {
  return [
    u[1] * v[2] - u[2] * v[1],
    u[2] * v[0] - u[0] * v[2],
    u[0] * v[1] - u[1] * v[0],
  ];
}

export function norm3(v: Vec3): number {
  return Math.hypot(v[0], v[1], v[2]);
}

export function normalize3(v: Vec3): Vec3 {
  const n = norm3(v);
  if (n < EPS) return [0, 0, 0];
  return [v[0] / n, v[1] / n, v[2] / n];
}

export function projOntoVec3(b: Vec3, u: Vec3): Vec3 {
  const denom = dot3(u, u);
  if (denom < EPS) return [0, 0, 0];
  return scale3(u, dot3(b, u) / denom);
}

// ==========================================
// 2x2 & 3x3 Matrix Operations & Determinants
// ==========================================

export function mulMat2Vec2(A: Mat2, v: Vec2): Vec2 {
  return [
    A[0][0] * v[0] + A[0][1] * v[1],
    A[1][0] * v[0] + A[1][1] * v[1],
  ];
}

export function mulMat2(A: Mat2, B: Mat2): Mat2 {
  return [
    [
      A[0][0] * B[0][0] + A[0][1] * B[1][0],
      A[0][0] * B[0][1] + A[0][1] * B[1][1],
    ],
    [
      A[1][0] * B[0][0] + A[1][1] * B[1][0],
      A[1][0] * B[0][1] + A[1][1] * B[1][1],
    ],
  ];
}

export function transpose2(A: Mat2): Mat2 {
  return [
    [A[0][0], A[1][0]],
    [A[0][1], A[1][1]],
  ];
}

export function trace2(A: Mat2): number {
  return A[0][0] + A[1][1];
}

export function det2(A: Mat2): number {
  return A[0][0] * A[1][1] - A[0][1] * A[1][0];
}

export function mulMat3Vec3(A: Mat3, v: Vec3): Vec3 {
  return [
    A[0][0] * v[0] + A[0][1] * v[1] + A[0][2] * v[2],
    A[1][0] * v[0] + A[1][1] * v[1] + A[1][2] * v[2],
    A[2][0] * v[0] + A[2][1] * v[1] + A[2][2] * v[2],
  ];
}

export function mulMat3(A: Mat3, B: Mat3): Mat3 {
  const result: Mat3 = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      result[i][j] =
        A[i][0] * B[0][j] + A[i][1] * B[1][j] + A[i][2] * B[2][j];
    }
  }
  return result;
}

export function transpose3(A: Mat3): Mat3 {
  return [
    [A[0][0], A[1][0], A[2][0]],
    [A[0][1], A[1][1], A[2][1]],
    [A[0][2], A[1][2], A[2][2]],
  ];
}

export function trace3(A: Mat3): number {
  return A[0][0] + A[1][1] + A[2][2];
}

export function det3(A: Mat3): number {
  return (
    A[0][0] * (A[1][1] * A[2][2] - A[1][2] * A[2][1]) -
    A[0][1] * (A[1][0] * A[2][2] - A[1][2] * A[2][0]) +
    A[0][2] * (A[1][0] * A[2][1] - A[1][1] * A[2][0])
  );
}

// ==========================================
// 2x2 Eigenvalues & Eigenvectors (Real & Complex)
// ==========================================

export type Eigen2x2Case =
  | 'two_real'
  | 'repeated_isotropic'
  | 'repeated_defective'
  | 'complex';

export interface Eigen2x2Result {
  kind: Eigen2x2Case;
  trace: number;
  det: number;
  discriminant: number;
  /** Real or complex eigenvalues */
  eigenvalues: [Complex, Complex];
  /** Normalized real basis eigenvectors (length 0, 1, or 2) */
  realEigenvectors: Array<{ lambda: number; vector: Vec2 }>;
  /** Complex eigenvectors when discriminant < 0 */
  complexEigenvectors?: [ComplexVec2, ComplexVec2];
  /** Diagonalizable over R? */
  isRealDiagonalizable: boolean;
  /** Every non-zero vector is an eigenvector (A = lambda * I)? */
  isIsotropic: boolean;
}

function findNullVector2x2(M: Mat2): Vec2 {
  const r0Norm = Math.hypot(M[0][0], M[0][1]);
  const r1Norm = Math.hypot(M[1][0], M[1][1]);
  if (r0Norm >= r1Norm) {
    if (r0Norm < 1e-8) return [1, 0];
    const v = normalize2([-M[0][1], M[0][0]]);
    // Canonical sign: prefer positive x, or positive y if x ~ 0
    if (v[0] < -1e-6 || (Math.abs(v[0]) <= 1e-6 && v[1] < 0)) {
      return [-v[0], -v[1]];
    }
    return v;
  } else {
    const v = normalize2([-M[1][1], M[1][0]]);
    if (v[0] < -1e-6 || (Math.abs(v[0]) <= 1e-6 && v[1] < 0)) {
      return [-v[0], -v[1]];
    }
    return v;
  }
}

export function eigen2x2(A: Mat2): Eigen2x2Result {
  const tr = trace2(A);
  const d = det2(A);
  const disc = tr * tr - 4 * d;
  const tol = 1e-7;

  if (disc > tol) {
    const sqrtDisc = Math.sqrt(disc);
    const l1 = (tr + sqrtDisc) / 2;
    const l2 = (tr - sqrtDisc) / 2;
    const v1 = findNullVector2x2([
      [A[0][0] - l1, A[0][1]],
      [A[1][0], A[1][1] - l1],
    ]);
    const v2 = findNullVector2x2([
      [A[0][0] - l2, A[0][1]],
      [A[1][0], A[1][1] - l2],
    ]);
    return {
      kind: 'two_real',
      trace: tr,
      det: d,
      discriminant: disc,
      eigenvalues: [
        { re: l1, im: 0 },
        { re: l2, im: 0 },
      ],
      realEigenvectors: [
        { lambda: l1, vector: v1 },
        { lambda: l2, vector: v2 },
      ],
      isRealDiagonalizable: true,
      isIsotropic: false,
    };
  }

  if (Math.abs(disc) <= tol) {
    const lambda = tr / 2;
    const M: Mat2 = [
      [A[0][0] - lambda, A[0][1]],
      [A[1][0], A[1][1] - lambda],
    ];
    const frobNorm = Math.hypot(M[0][0], M[0][1], M[1][0], M[1][1]);
    if (frobNorm < 1e-6) {
      return {
        kind: 'repeated_isotropic',
        trace: tr,
        det: d,
        discriminant: 0,
        eigenvalues: [
          { re: lambda, im: 0 },
          { re: lambda, im: 0 },
        ],
        realEigenvectors: [
          { lambda, vector: [1, 0] },
          { lambda, vector: [0, 1] },
        ],
        isRealDiagonalizable: true,
        isIsotropic: true,
      };
    }

    const v1 = findNullVector2x2(M);
    return {
      kind: 'repeated_defective',
      trace: tr,
      det: d,
      discriminant: 0,
      eigenvalues: [
        { re: lambda, im: 0 },
        { re: lambda, im: 0 },
      ],
      realEigenvectors: [{ lambda, vector: v1 }],
      isRealDiagonalizable: false,
      isIsotropic: false,
    };
  }

  // Complex conjugate case: lambda = alpha +- i * beta
  const alpha = tr / 2;
  const beta = Math.sqrt(-disc) / 2;

  let cv1: ComplexVec2;
  if (Math.abs(A[0][1]) >= Math.abs(A[1][0]) && Math.abs(A[0][1]) > tol) {
    // (a - alpha - i*beta)*v1 + b*v2 = 0 => v = [b, (alpha - a) + i*beta]
    cv1 = {
      re: [A[0][1], alpha - A[0][0]],
      im: [0, beta],
    };
  } else if (Math.abs(A[1][0]) > tol) {
    // c*v1 + (d - alpha - i*beta)*v2 = 0 => v = [(alpha - d) + i*beta, -c] -> [alpha - d, c] + i*[beta, 0]
    cv1 = {
      re: [alpha - A[1][1], A[1][0]],
      im: [beta, 0],
    };
  } else {
    cv1 = {
      re: [1, 0],
      im: [0, 1],
    };
  }

  const cv2: ComplexVec2 = {
    re: [cv1.re[0], cv1.re[1]],
    im: [-cv1.im[0], -cv1.im[1]],
  };

  return {
    kind: 'complex',
    trace: tr,
    det: d,
    discriminant: disc,
    eigenvalues: [
      { re: alpha, im: beta },
      { re: alpha, im: -beta },
    ],
    realEigenvectors: [],
    complexEigenvectors: [cv1, cv2],
    isRealDiagonalizable: false,
    isIsotropic: false,
  };
}

export interface EigenDirectionProbe {
  x: Vec2;
  Ax: Vec2;
  isAligned: boolean;
  lambdaApprox: number;
  angleDiffDeg: number;
}

/**
 * Probes whether unit vector x(theta) and A*x are collinear within angular tolerance (degrees).
 */
export function probeEigenDirection2D(
  A: Mat2,
  thetaDeg: number,
  toleranceDeg = 4.0
): EigenDirectionProbe {
  const rad = (thetaDeg * Math.PI) / 180;
  const x: Vec2 = [Math.cos(rad), Math.sin(rad)];
  const Ax = mulMat2Vec2(A, x);
  const lenAx = norm2(Ax);

  // If A*x ~ 0, then x is in Nul(A), so it is an eigenvector with lambda = 0!
  if (lenAx < 1e-3) {
    return {
      x,
      Ax,
      isAligned: true,
      lambdaApprox: 0,
      angleDiffDeg: 0,
    };
  }

  // Cross product magnitude |x1 * Ax2 - x2 * Ax1| = |sin(phi)| * |Ax|
  const cross = Math.abs(x[0] * Ax[1] - x[1] * Ax[0]);
  const sinPhi = Math.min(1, cross / lenAx);
  const angleDiffDeg = (Math.asin(sinPhi) * 180) / Math.PI;
  const lambdaApprox = dot2(x, Ax);

  return {
    x,
    Ax,
    isAligned: angleDiffDeg <= toleranceDeg,
    lambdaApprox,
    angleDiffDeg,
  };
}

// ==========================================
// Gram-Schmidt in R^3
// ==========================================

export interface GramSchmidt3DResult {
  x1: Vec3;
  x2: Vec3;
  x3: Vec3;
  v1: Vec3;
  v2: Vec3;
  v3: Vec3;
  u1: Vec3;
  u2: Vec3;
  u3: Vec3;
  projX2OnV1: Vec3;
  projX3OnV1: Vec3;
  projX3OnV2: Vec3;
  projX3OnW12: Vec3;
  isIndependent: boolean;
}

export function gramSchmidt3D(
  x1: Vec3,
  x2: Vec3,
  x3: Vec3
): GramSchmidt3DResult {
  const v1: Vec3 = [...x1];
  const projX2OnV1 = projOntoVec3(x2, v1);
  const v2 = sub3(x2, projX2OnV1);

  const projX3OnV1 = projOntoVec3(x3, v1);
  const projX3OnV2 = projOntoVec3(x3, v2);
  const projX3OnW12 = add3(projX3OnV1, projX3OnV2);
  const v3 = sub3(x3, projX3OnW12);

  const n1 = norm3(v1);
  const n2 = norm3(v2);
  const n3 = norm3(v3);

  const u1 = normalize3(v1);
  const u2 = normalize3(v2);
  const u3 = normalize3(v3);

  return {
    x1,
    x2,
    x3,
    v1,
    v2,
    v3,
    u1,
    u2,
    u3,
    projX2OnV1,
    projX3OnV1,
    projX3OnV2,
    projX3OnW12,
    isIndependent: n1 > 1e-6 && n2 > 1e-6 && n3 > 1e-6,
  };
}

// ==========================================
// Orthogonal Projection onto a Plane W = Span{a1, a2} in R^3
// ==========================================

export interface PlaneProjection3DResult {
  b: Vec3;
  bHat: Vec3;
  z: Vec3;
  errorNorm: number;
  dotZBHat: number;
  dotZA1: number;
  dotZA2: number;
  /** Orthonormal basis {u1, u2} of W */
  u1: Vec3;
  u2: Vec3;
  /** Unit normal to W */
  normal: Vec3;
  /** Coordinates in orthonormal basis: bHat = c1*u1 + c2*u2 */
  orthoCoords: [number, number];
}

export function projectOntoPlane3D(
  b: Vec3,
  a1: Vec3,
  a2: Vec3
): PlaneProjection3DResult {
  // Construct orthonormal basis {u1, u2} of W = Span{a1, a2}
  const v1 = a1;
  const v2 = sub3(a2, projOntoVec3(a2, v1));
  const u1 = normalize3(v1);
  const u2 = normalize3(v2);
  const normal = normalize3(cross3(u1, u2));

  const c1 = dot3(b, u1);
  const c2 = dot3(b, u2);
  const bHat = add3(scale3(u1, c1), scale3(u2, c2));
  const z = sub3(b, bHat);

  return {
    b,
    bHat,
    z,
    errorNorm: norm3(z),
    dotZBHat: dot3(z, bHat),
    dotZA1: dot3(z, a1),
    dotZA2: dot3(z, a2),
    u1,
    u2,
    normal,
    orthoCoords: [c1, c2],
  };
}

// ==========================================
// Least Squares Line Fit (y = c0 + c1 * x)
// ==========================================

export interface LeastSquares2DResult {
  /** Intercept c0 */
  c0: number;
  /** Slope c1 */
  c1: number;
  /** A^T A (2x2 normal matrix) */
  ATA: Mat2;
  /** A^T b (2x1 vector) */
  ATb: Vec2;
  /** Fitted y_hat values */
  fittedY: number[];
  /** Vertical residuals e_i = y_i - y_hat_i */
  residuals: number[];
  /** Sum of squared errors ||b - A x_hat||^2 */
  sse: number;
  /** Root error norm ||b - A x_hat|| */
  errorNorm: number;
  /** True if all x_i are virtually identical */
  isDegenerate: boolean;
}

export function leastSquaresLine2D(points: Vec2[]): LeastSquares2DResult {
  const n = points.length;
  if (n === 0) {
    return {
      c0: 0,
      c1: 0,
      ATA: [
        [0, 0],
        [0, 0],
      ],
      ATb: [0, 0],
      fittedY: [],
      residuals: [],
      sse: 0,
      errorNorm: 0,
      isDegenerate: true,
    };
  }

  let sumX = 0;
  let sumX2 = 0;
  let sumY = 0;
  let sumXY = 0;

  for (const [x, y] of points) {
    sumX += x;
    sumX2 += x * x;
    sumY += y;
    sumXY += x * y;
  }

  const ATA: Mat2 = [
    [n, sumX],
    [sumX, sumX2],
  ];
  const ATb: Vec2 = [sumY, sumXY];
  const d = det2(ATA);

  if (Math.abs(d) < 1e-8) {
    const meanY = sumY / n;
    const fittedY = points.map(() => meanY);
    const residuals = points.map(([, y]) => y - meanY);
    const sse = residuals.reduce((acc, r) => acc + r * r, 0);
    return {
      c0: meanY,
      c1: 0,
      ATA,
      ATb,
      fittedY,
      residuals,
      sse,
      errorNorm: Math.sqrt(sse),
      isDegenerate: true,
    };
  }

  // Solve 2x2 system ATA * [c0, c1]^T = ATb via Cramer's / inverse formula
  const c0 = (ATA[1][1] * ATb[0] - ATA[0][1] * ATb[1]) / d;
  const c1 = (-ATA[1][0] * ATb[0] + ATA[0][0] * ATb[1]) / d;

  const fittedY = points.map(([x]) => c0 + c1 * x);
  const residuals = points.map(([, y], i) => y - fittedY[i]);
  const sse = residuals.reduce((acc, r) => acc + r * r, 0);

  return {
    c0,
    c1,
    ATA,
    ATb,
    fittedY,
    residuals,
    sse,
    errorNorm: Math.sqrt(sse),
    isDegenerate: false,
  };
}

// ==========================================
// Sprint 2: RREF, Inverses, Span, Null/Col Space & Coordinates
// ==========================================

const TOL = 1e-6;

export interface RrefResult {
  rref: number[][];
  pivotCols: number[];
  rank: number;
  nullity: number;
}

/**
 * Computes Reduced Row Echelon Form (RREF) using Gauss-Jordan elimination with partial pivoting.
 */
export function rref(matrix: number[][], eps = TOL): RrefResult {
  const m = matrix.length;
  const n = m > 0 ? matrix[0].length : 0;
  const M = matrix.map((row) => [...row]);
  const pivotCols: number[] = [];

  let pivotRow = 0;
  for (let col = 0; col < n && pivotRow < m; col++) {
    // Partial pivoting: find row with largest absolute value in current column
    let maxRow = pivotRow;
    let maxVal = Math.abs(M[pivotRow][col]);
    for (let r = pivotRow + 1; r < m; r++) {
      const v = Math.abs(M[r][col]);
      if (v > maxVal) {
        maxVal = v;
        maxRow = r;
      }
    }

    if (maxVal <= eps) {
      // No pivot in this column; zero out tiny numerical noise below
      for (let r = pivotRow; r < m; r++) {
        M[r][col] = 0;
      }
      continue;
    }

    // Swap maxRow into pivotRow
    if (maxRow !== pivotRow) {
      const tmp = M[pivotRow];
      M[pivotRow] = M[maxRow];
      M[maxRow] = tmp;
    }

    // Scale pivot row so leading entry is 1
    const pivotVal = M[pivotRow][col];
    for (let c = col; c < n; c++) {
      M[pivotRow][c] /= pivotVal;
    }
    M[pivotRow][col] = 1;

    // Eliminate all other entries in this column
    for (let r = 0; r < m; r++) {
      if (r === pivotRow) continue;
      const factor = M[r][col];
      if (Math.abs(factor) > eps) {
        for (let c = col; c < n; c++) {
          M[r][c] -= factor * M[pivotRow][c];
        }
      }
      M[r][col] = 0;
    }

    pivotCols.push(col);
    pivotRow++;
  }

  // Clean near-zero residuals
  for (let r = 0; r < m; r++) {
    for (let c = 0; c < n; c++) {
      if (Math.abs(M[r][c]) <= eps) {
        M[r][c] = 0;
      }
    }
  }

  const rank = pivotCols.length;
  return {
    rref: M,
    pivotCols,
    rank,
    nullity: Math.max(0, n - rank),
  };
}

export function inv2(A: Mat2, eps = TOL): Mat2 | null {
  const d = det2(A);
  if (Math.abs(d) <= eps) return null;
  return [
    [cleanZero(A[1][1] / d, eps), cleanZero(-A[0][1] / d, eps)],
    [cleanZero(-A[1][0] / d, eps), cleanZero(A[0][0] / d, eps)],
  ];
}

export function inv3(A: Mat3, eps = TOL): Mat3 | null {
  const d = det3(A);
  if (Math.abs(d) <= eps) return null;

  const c00 = A[1][1] * A[2][2] - A[1][2] * A[2][1];
  const c01 = -(A[1][0] * A[2][2] - A[1][2] * A[2][0]);
  const c02 = A[1][0] * A[2][1] - A[1][1] * A[2][0];

  const c10 = -(A[0][1] * A[2][2] - A[0][2] * A[2][1]);
  const c11 = A[0][0] * A[2][2] - A[0][2] * A[2][0];
  const c12 = -(A[0][0] * A[2][1] - A[0][1] * A[2][0]);

  const c20 = A[0][1] * A[1][2] - A[0][2] * A[1][1];
  const c21 = -(A[0][0] * A[1][2] - A[0][2] * A[1][0]);
  const c22 = A[0][0] * A[1][1] - A[0][1] * A[1][0];

  return [
    [cleanZero(c00 / d, eps), cleanZero(c10 / d, eps), cleanZero(c20 / d, eps)],
    [cleanZero(c01 / d, eps), cleanZero(c11 / d, eps), cleanZero(c21 / d, eps)],
    [cleanZero(c02 / d, eps), cleanZero(c12 / d, eps), cleanZero(c22 / d, eps)],
  ];
}

export interface SpanCheck3DResult {
  consistent: boolean;
  weights?: number[];
  spanDim: 0 | 1 | 2 | 3;
  pivotCols: number[];
  rrefAugmented: number[][];
}

/**
 * Checks whether `target` lies in Span(vectors) in R^3 and computes a particular weight solution if consistent.
 */
export function isInSpan3D(
  vectors: Vec3[],
  target: Vec3,
  eps = TOL
): SpanCheck3DResult {
  const k = vectors.length;
  if (k === 0) {
    const isZero = norm3(target) <= eps;
    return {
      consistent: isZero,
      weights: isZero ? [] : undefined,
      spanDim: 0,
      pivotCols: [],
      rrefAugmented: [[target[0]], [target[1]], [target[2]]],
    };
  }

  const A: number[][] = [
    vectors.map((v) => v[0]),
    vectors.map((v) => v[1]),
    vectors.map((v) => v[2]),
  ];
  const aug: number[][] = [
    [...A[0], target[0]],
    [...A[1], target[1]],
    [...A[2], target[2]],
  ];

  const rrefA = rref(A, eps);
  const rrefAug = rref(aug, eps);
  const spanDim = Math.min(3, rrefA.rank) as 0 | 1 | 2 | 3;

  // Consistent iff the rightmost column (index k) is NOT a pivot column
  const hasPivotInLastCol = rrefAug.pivotCols.includes(k);
  if (hasPivotInLastCol) {
    return {
      consistent: false,
      spanDim,
      pivotCols: rrefA.pivotCols,
      rrefAugmented: rrefAug.rref,
    };
  }

  const weights = new Array<number>(k).fill(0);
  rrefAug.pivotCols.forEach((pCol, rowIdx) => {
    if (pCol < k) {
      weights[pCol] = cleanZero(rrefAug.rref[rowIdx][k], eps);
    }
  });

  return {
    consistent: true,
    weights,
    spanDim,
    pivotCols: rrefA.pivotCols,
    rrefAugmented: rrefAug.rref,
  };
}

export type SpanKind3D = 'point' | 'line' | 'plane' | 'space';

export interface SpanGeometry3DResult {
  kind: SpanKind3D;
  dim: 0 | 1 | 2 | 3;
  /** Orthonormal basis of the span (0, 1, 2, or 3 vectors) */
  basis: Vec3[];
  pivotCols: number[];
}

/**
 * Classifies Span(vectors) in R^3 and returns an orthonormal basis for 3D visualization.
 */
export function spanGeometry3D(
  vectors: Vec3[],
  eps = TOL
): SpanGeometry3DResult {
  const k = vectors.length;
  if (k === 0) {
    return { kind: 'point', dim: 0, basis: [], pivotCols: [] };
  }

  const A: number[][] = [
    vectors.map((v) => v[0]),
    vectors.map((v) => v[1]),
    vectors.map((v) => v[2]),
  ];
  const { pivotCols, rank } = rref(A, eps);

  if (rank === 0) {
    return { kind: 'point', dim: 0, basis: [], pivotCols };
  }

  if (rank === 1) {
    const u1 = normalize3(vectors[pivotCols[0]]);
    return { kind: 'line', dim: 1, basis: [u1], pivotCols };
  }

  if (rank === 2) {
    const p1 = vectors[pivotCols[0]];
    const p2 = vectors[pivotCols[1]];
    const u1 = normalize3(p1);
    const u2 = normalize3(sub3(p2, projOntoVec3(p2, u1)));
    return { kind: 'plane', dim: 2, basis: [u1, u2], pivotCols };
  }

  const gs = gramSchmidt3D(
    vectors[pivotCols[0]],
    vectors[pivotCols[1]],
    vectors[pivotCols[2]]
  );
  return {
    kind: 'space',
    dim: 3,
    basis: [gs.u1, gs.u2, gs.u3],
    pivotCols,
  };
}

/**
 * Returns normalized basis vector(s) for Nul(A) in R^2 when |det(A)| <= eps.
 */
export function nullSpace2D(A: Mat2, eps = TOL): Vec2[] {
  if (Math.abs(det2(A)) > eps) {
    return [];
  }

  const r0Norm = Math.hypot(A[0][0], A[0][1]);
  const r1Norm = Math.hypot(A[1][0], A[1][1]);

  if (r0Norm <= eps && r1Norm <= eps) {
    return [
      [1, 0],
      [0, 1],
    ];
  }

  const row = r0Norm >= r1Norm ? A[0] : A[1];
  const v = normalize2([-row[1], row[0]]);
  if (v[0] < -eps || (Math.abs(v[0]) <= eps && v[1] < 0)) {
    return [[-v[0], -v[1]]];
  }
  return [v];
}

/**
 * Returns basis vector(s) for Col(A) in R^2.
 */
export function colSpace2D(A: Mat2, eps = TOL): Vec2[] {
  const c1: Vec2 = [A[0][0], A[1][0]];
  const c2: Vec2 = [A[0][1], A[1][1]];
  const n1 = norm2(c1);
  const n2 = norm2(c2);

  if (n1 <= eps && n2 <= eps) {
    return [];
  }

  if (Math.abs(det2(A)) > eps) {
    return [c1, c2];
  }

  const dom = n1 >= n2 ? c1 : c2;
  return [normalize2(dom)];
}

/**
 * Packs two 2D basis vectors b1, b2 as columns of a 2x2 change-of-coordinates matrix P_B = [b1 b2].
 */
export function basisToMat2(b1: Vec2, b2: Vec2): Mat2 {
  return [
    [b1[0], b2[0]],
    [b1[1], b2[1]],
  ];
}

export interface ChangeOfCoords2DResult {
  PB: Mat2;
  PC: Mat2;
  PBInv: Mat2 | null;
  PCInv: Mat2 | null;
  /** P_{C <- B} = P_C^{-1} * P_B */
  P_C_from_B: Mat2 | null;
  /** P_{B <- C} = P_B^{-1} * P_C */
  P_B_from_C: Mat2 | null;
}

/**
 * Computes change-of-coordinates matrices between bases B (columns of B) and C (columns of C).
 */
export function changeOfCoords2D(
  B: Mat2,
  C: Mat2,
  eps = TOL
): ChangeOfCoords2DResult {
  const PBInv = inv2(B, eps);
  const PCInv = inv2(C, eps);
  return {
    PB: B,
    PC: C,
    PBInv,
    PCInv,
    P_C_from_B: PCInv ? mulMat2(PCInv, B) : null,
    P_B_from_C: PBInv ? mulMat2(PBInv, C) : null,
  };
}

/**
 * Linearly interpolates between 2x2 matrices M0 and M1: (1 - t)*M0 + t*M1.
 */
export function lerpMat2(M0: Mat2, M1: Mat2, t: number): Mat2 {
  const s = 1 - t;
  return [
    [s * M0[0][0] + t * M1[0][0], s * M0[0][1] + t * M1[0][1]],
    [s * M0[1][0] + t * M1[1][0], s * M0[1][1] + t * M1[1][1]],
  ];
}

// ==========================================
// Formatting Utilities
// ==========================================

export function cleanZero(val: number, eps = 1e-6): number {
  return Math.abs(val) < eps ? 0 : val;
}

export function fmtNum(val: number, decimals = 2): string {
  const c = cleanZero(val);
  if (Number.isInteger(c)) return c.toString();
  const fixed = c.toFixed(decimals);
  return fixed.replace(/\.?0+$/, '');
}
