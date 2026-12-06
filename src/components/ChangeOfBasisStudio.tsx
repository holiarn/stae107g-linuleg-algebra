import React, { useState, useEffect, useMemo } from 'react';
import {
  Vec2,
  Mat2,
  det2,
  inv2,
  mulMat2,
  mulMat2Vec2,
  scale2,
  basisToMat2,
  changeOfCoords2D,
  cleanZero,
  fmtNum,
} from '../math/linalg';
import {
  Plane2D,
  Vector2DSpec,
  Line2DSpec,
  Segment2DSpec,
  BasisGrid2DSpec,
  DraggableHandle2D,
} from './Plane2D';
import { MathTex, MathText } from './MathTex';
import { getGraphPalette, adaptGraphColor } from '../utils/graphTheme';
import {
  AlertTriangle,
  ArrowLeftRight,
  CheckCircle2,
  GraduationCap,
  Grid,
  Compass,
  Sparkles,
} from 'lucide-react';

export interface CobPreset {
  id: string;
  label: string;
  tooltip: string;
  b1: Vec2;
  b2: Vec2;
  c1: Vec2;
  c2: Vec2;
  defaultX: Vec2;
}

export const COB_PRESETS: CobPreset[] = [
  {
    id: 'lec15_ex3',
    label: 'Fyrirlestur 15 (Sýnidæmi 3)',
    tooltip: 'B = {(1,2), (3,1)}, C = {(1,0), (2,1)}',
    b1: [1, 2],
    b2: [3, 1],
    c1: [1, 0],
    c2: [2, 1],
    defaultX: [4, 3],
  },
  {
    id: 'hd7_d1',
    label: 'Heimadæmi 7 · Dæmi 1',
    tooltip: 'B = {(-3,1), (-4,1)}, C = {(5,1), (4,1)}',
    b1: [-3, 1],
    b2: [-4, 1],
    c1: [5, 1],
    c2: [4, 1],
    defaultX: [1, 1],
  },
  {
    id: 'ws10_d8',
    label: 'Vinnustofa 10 · Dæmi 8',
    tooltip: 'B = {(1,2), (1,3)}, C = {(1,1), (1,-1)}',
    b1: [1, 2],
    b2: [1, 3],
    c1: [1, 1],
    c2: [1, -1],
    defaultX: [2, 4],
  },
];

export interface TbPreset {
  id: string;
  label: string;
  tooltip: string;
  b1: Vec2;
  b2: Vec2;
  matB: Mat2;
  defaultX: Vec2;
}

export const TB_PRESETS: TbPreset[] = [
  {
    id: 'eigen_diag',
    label: 'Teygja eftir eigingrunni → hornalínufylki!',
    tooltip: 'B = [[2,1],[1,2]], B = {(1,1), (1,-1)} ⇒ [T]_B = diag(3, 1)',
    b1: [1, 1],
    b2: [1, -1],
    matB: [
      [2, 1],
      [1, 2],
    ],
    defaultX: [2, 0],
  },
  {
    id: 'skew_reflect',
    label: 'Speglun í skekktum grunni',
    tooltip: 'Speglun um y = x í grunni B = {(2,1), (0,1)}',
    b1: [2, 1],
    b2: [0, 1],
    matB: [
      [0, 1],
      [1, 0],
    ],
    defaultX: [2, 3],
  },
  {
    id: 'int_shear',
    label: 'Skekking í almennum grunni',
    tooltip: 'Heiltöludæmi: B = {(1,1), (1,2)}, det P = 1',
    b1: [1, 1],
    b2: [1, 2],
    matB: [
      [1, 1],
      [0, 2],
    ],
    defaultX: [1, 1],
  },
];

export interface TransformInBasis2DResult {
  P: Mat2;
  PInv: Mat2 | null;
  BP: Mat2;
  TB: Mat2 | null;
  detP: number;
  isSingular: boolean;
  isDiagonal: boolean;
}

/**
 * Computes [T]_B = P^{-1} B P for T(x) = B x relative to basis B = {columns of P}.
 */
export function computeTransformInBasis2D(
  matB: Mat2,
  P: Mat2,
  eps = 1e-4
): TransformInBasis2DResult {
  const detP = det2(P);
  const PInv = inv2(P, eps);
  const BP = mulMat2(matB, P);
  const TB = PInv ? mulMat2(PInv, BP) : null;
  const isDiagonal = Boolean(
    TB && Math.abs(TB[0][1]) < eps && Math.abs(TB[1][0]) < eps
  );
  return {
    P,
    PInv,
    BP,
    TB,
    detP,
    isSingular: !PInv,
    isDiagonal,
  };
}

// ==========================================
// Pure Rational Formatting & Gauss-Jordan Helpers
// ==========================================

function gcdInt(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

/**
 * Formats a real number as a clean integer or simplified LaTeX fraction (\tfrac{p}{q}) when exact within tolerance.
 */
export function fmtFracTex(val: number, maxDenom = 60): string {
  const c = cleanZero(val, 1e-7);
  if (c === 0) return '0';
  const rounded = Math.round(c);
  if (Math.abs(c - rounded) < 1e-6) {
    return rounded.toString();
  }
  for (let q = 2; q <= maxDenom; q++) {
    const p = Math.round(c * q);
    if (Math.abs(c - p / q) < 1e-5) {
      const g = gcdInt(p, q);
      const num = p / g;
      const den = q / g;
      if (den === 1) return num.toString();
      const sign = num < 0 ? '-' : '';
      return `${sign}\\tfrac{${Math.abs(num)}}{${den}}`;
    }
  }
  return fmtNum(c, 2);
}

/**
 * Formats a real number as plain text fraction/decimal for readout chips.
 */
export function fmtFracText(val: number, maxDenom = 60): string {
  const c = cleanZero(val, 1e-7);
  if (c === 0) return '0';
  const rounded = Math.round(c);
  if (Math.abs(c - rounded) < 1e-6) return rounded.toString();
  for (let q = 2; q <= maxDenom; q++) {
    const p = Math.round(c * q);
    if (Math.abs(c - p / q) < 1e-5) {
      const g = gcdInt(p, q);
      const num = p / g;
      const den = q / g;
      return den === 1 ? num.toString() : `${num}/${den}`;
    }
  }
  return fmtNum(c, 2);
}

/**
 * Renders a 2x2 or 2x4 matrix as KaTeX bmatrix/array using clean rational fractions.
 */
export function texMatFrac(
  M: readonly (readonly number[])[],
  augmentAt?: number
): string {
  const rows = M.map((row) => row.map((x) => fmtFracTex(x)).join(' & ')).join(
    ' \\\\ '
  );
  if (augmentAt === undefined) return `\\begin{bmatrix} ${rows} \\end{bmatrix}`;
  const n = M[0]?.length ?? 0;
  const spec = 'c'.repeat(augmentAt) + '|' + 'c'.repeat(n - augmentAt);
  return `\\left[\\begin{array}{${spec}} ${rows} \\end{array}\\right]`;
}

export function texColFrac(v: readonly number[]): string {
  return `\\begin{bmatrix} ${v.map((x) => fmtFracTex(x)).join(' \\\\ ')} \\end{bmatrix}`;
}

function fmtFactorPrefix(absVal: number): string {
  if (Math.abs(absVal - 1) < 1e-6) return '';
  return `${fmtFracTex(absVal)}\\,`;
}

function fmtScaleFactorTex(val: number): string {
  const f = fmtFracTex(val);
  return f.includes('\\tfrac') ? `\\left(${f}\\right)` : f;
}

export interface GaussJordanStep2x4 {
  opTex: string;
  matrix: number[][];
}

/**
 * Builds step-by-step Gauss-Jordan elimination from [P_C | P_B] to [I | P_{C <- B}].
 * Returns null if P_C is singular.
 */
export function buildGaussJordanSteps2x2(
  PC: Mat2,
  PB: Mat2,
  eps = 1e-6
): GaussJordanStep2x4[] | null {
  if (Math.abs(det2(PC)) <= eps) return null;

  const M: number[][] = [
    [PC[0][0], PC[0][1], PB[0][0], PB[0][1]],
    [PC[1][0], PC[1][1], PB[1][0], PB[1][1]],
  ];

  const cloneMat = () =>
    M.map((row) => row.map((v) => cleanZero(v, 1e-9)));

  const steps: GaussJordanStep2x4[] = [
    {
      opTex: '\\text{Uppsetning: } [P_{\\mathcal{C}} \\mid P_{\\mathcal{B}}]',
      matrix: cloneMat(),
    },
  ];

  // Step 1: Row swap if top-left entry is zero
  if (Math.abs(M[0][0]) <= eps) {
    const tmp = M[0];
    M[0] = M[1];
    M[1] = tmp;
    steps.push({
      opTex: 'R_1 \\leftrightarrow R_2',
      matrix: cloneMat(),
    });
  }

  // Step 2: Normalize R1 so M[0][0] = 1
  if (Math.abs(M[0][0] - 1) > eps) {
    const s = 1 / M[0][0];
    for (let c = 0; c < 4; c++) M[0][c] *= s;
    M[0][0] = 1;
    steps.push({
      opTex: `R_1 \\leftarrow ${fmtScaleFactorTex(s)}\\, R_1`,
      matrix: cloneMat(),
    });
  }

  // Step 3: Eliminate M[1][0]
  if (Math.abs(M[1][0]) > eps) {
    const factor = M[1][0];
    for (let c = 0; c < 4; c++) M[1][c] -= factor * M[0][c];
    M[1][0] = 0;
    const signOp = factor > 0 ? '-' : '+';
    steps.push({
      opTex: `R_2 \\leftarrow R_2 ${signOp} ${fmtFactorPrefix(Math.abs(factor))}R_1`,
      matrix: cloneMat(),
    });
  }

  // Step 4: Normalize R2 so M[1][1] = 1
  if (Math.abs(M[1][1] - 1) > eps) {
    const s = 1 / M[1][1];
    for (let c = 0; c < 4; c++) M[1][c] *= s;
    M[1][1] = 1;
    steps.push({
      opTex: `R_2 \\leftarrow ${fmtScaleFactorTex(s)}\\, R_2`,
      matrix: cloneMat(),
    });
  }

  // Step 5: Back-eliminate M[0][1]
  if (Math.abs(M[0][1]) > eps) {
    const factor = M[0][1];
    for (let c = 0; c < 4; c++) M[0][c] -= factor * M[1][c];
    M[0][1] = 0;
    const signOp = factor > 0 ? '-' : '+';
    steps.push({
      opTex: `R_1 \\leftarrow R_1 ${signOp} ${fmtFactorPrefix(Math.abs(factor))}R_2`,
      matrix: cloneMat(),
    });
  }

  return steps;
}

// ==========================================
// Safe Numeric Input Cell
// ==========================================

interface NumericCellProps {
  value: number;
  ariaLabel: string;
  accentClass?: string;
  onCommit: (val: number) => void;
}

const NumericCell: React.FC<NumericCellProps> = ({
  value,
  ariaLabel,
  accentClass = 'focus:border-indigo-500',
  onCommit,
}) => {
  const [draft, setDraft] = useState<string>(fmtNum(value, 2));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setDraft(fmtNum(value, 2));
    }
  }, [value, focused]);

  return (
    <input
      type="text"
      inputMode="decimal"
      aria-label={ariaLabel}
      value={draft}
      onFocus={(e) => {
        setFocused(true);
        e.target.select();
      }}
      onBlur={() => {
        setFocused(false);
        const parsed = Number(draft.replace(',', '.'));
        if (Number.isFinite(parsed) && draft.trim() !== '') {
          onCommit(Math.max(-9, Math.min(9, parsed)));
          setDraft(fmtNum(Math.max(-9, Math.min(9, parsed)), 2));
        } else {
          setDraft(fmtNum(value, 2));
        }
      }}
      onChange={(e) => {
        const next = e.target.value;
        setDraft(next);
        const normalized = next.trim().replace(',', '.');
        if (
          normalized === '' ||
          normalized === '-' ||
          normalized === '.' ||
          normalized === '-.'
        ) {
          return;
        }
        const parsed = Number(normalized);
        if (Number.isFinite(parsed)) {
          onCommit(Math.max(-9, Math.min(9, parsed)));
        }
      }}
      className={`w-14 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-center font-mono text-xs font-bold text-slate-900 dark:text-slate-100 focus:outline-none ${accentClass}`}
    />
  );
};

// ==========================================
// Main ChangeOfBasisStudio Component
// ==========================================

type StudioMode = 'vectors' | 'transform';
type GridMode = 'E' | 'B' | 'C' | 'BC';
type WalkStep = 1 | 2 | 3 | null;
type SolverMethod = 'inverse' | 'gauss';

export interface ChangeOfBasisStudioProps {
  dark: boolean;
  presetId?: string;
  onPresetChange?: (presetId: string) => void;
}

export const ChangeOfBasisStudio: React.FC<ChangeOfBasisStudioProps> = ({
  dark,
  presetId: controlledPresetId,
  onPresetChange,
}) => {
  const pal = getGraphPalette(dark);

  const [studioMode, setStudioMode] = useState<StudioMode>('vectors');

  // Mode A state (Vector coordinate changes B <-> E <-> C)
  const initialPreset = COB_PRESETS[0];
  const [internalCobPresetId, setInternalCobPresetId] = useState<string>(
    controlledPresetId ?? initialPreset.id
  );
  const activeCobPresetId = controlledPresetId ?? internalCobPresetId;
  const setCobPresetId = (id: string) => {
    setInternalCobPresetId(id);
    onPresetChange?.(id);
  };

  const [b1, setB1] = useState<Vec2>([...initialPreset.b1]);
  const [b2, setB2] = useState<Vec2>([...initialPreset.b2]);
  const [c1, setC1] = useState<Vec2>([...initialPreset.c1]);
  const [c2, setC2] = useState<Vec2>([...initialPreset.c2]);
  const [xVec, setXVec] = useState<Vec2>([...initialPreset.defaultX]);

  const [gridMode, setGridMode] = useState<GridMode>('BC');
  const [walkStep, setWalkStep] = useState<WalkStep>(null);
  const [solverMethod, setSolverMethod] = useState<SolverMethod>('inverse');

  // Mode B state (Transformation in basis B: [T]_B = P^{-1} B P)
  const initialTbPreset = TB_PRESETS[0];
  const [tbPresetId, setTbPresetId] = useState<string>(initialTbPreset.id);
  const [tbB1, setTbB1] = useState<Vec2>([...initialTbPreset.b1]);
  const [tbB2, setTbB2] = useState<Vec2>([...initialTbPreset.b2]);
  const [matB, setMatB] = useState<Mat2>([
    [...initialTbPreset.matB[0]],
    [...initialTbPreset.matB[1]],
  ]);
  const [tbX, setTbX] = useState<Vec2>([...initialTbPreset.defaultX]);
  const [tbStep, setTbStep] = useState<WalkStep>(null);

  useEffect(() => {
    const found = COB_PRESETS.find((p) => p.id === activeCobPresetId);
    if (!found) return;
    setB1([...found.b1]);
    setB2([...found.b2]);
    setC1([...found.c1]);
    setC2([...found.c2]);
    setXVec([...found.defaultX]);
    setWalkStep(null);
    setGridMode('BC');
  }, [activeCobPresetId]);

  const handleSelectTbPreset = (p: TbPreset) => {
    setTbPresetId(p.id);
    setTbB1([...p.b1]);
    setTbB2([...p.b2]);
    setMatB([[...p.matB[0]], [...p.matB[1]]]);
    setTbX([...p.defaultX]);
    setTbStep(null);
  };

  const PB = useMemo(() => basisToMat2(b1, b2), [b1, b2]);
  const PC = useMemo(() => basisToMat2(c1, c2), [c1, c2]);
  const detPB = useMemo(() => det2(PB), [PB]);
  const detPC = useMemo(() => det2(PC), [PC]);
  const isBSingular = Math.abs(detPB) < 1e-4;
  const isCSingular = Math.abs(detPC) < 1e-4;

  const coordTransform = useMemo(
    () => changeOfCoords2D(PB, PC, 1e-4),
    [PB, PC]
  );

  const xB = useMemo<Vec2 | null>(
    () => (coordTransform.PBInv ? mulMat2Vec2(coordTransform.PBInv, xVec) : null),
    [coordTransform.PBInv, xVec]
  );

  const xC = useMemo<Vec2 | null>(
    () => (coordTransform.PCInv ? mulMat2Vec2(coordTransform.PCInv, xVec) : null),
    [coordTransform.PCInv, xVec]
  );

  const xCViaP = useMemo<Vec2 | null>(
    () =>
      coordTransform.P_C_from_B && xB
        ? mulMat2Vec2(coordTransform.P_C_from_B, xB)
        : null,
    [coordTransform.P_C_from_B, xB]
  );

  const gaussSteps = useMemo(
    () => buildGaussJordanSteps2x2(PC, PB, 1e-4),
    [PC, PB]
  );

  const handleToggleWalkStep = (step: 1 | 2 | 3) => {
    if (walkStep === step) {
      setWalkStep(null);
      setGridMode('BC');
      return;
    }
    setWalkStep(step);
    setGridMode(step === 1 ? 'B' : step === 2 ? 'E' : 'C');
  };

  const canvasRange = useMemo(() => {
    const coords = [
      b1[0],
      b1[1],
      b2[0],
      b2[1],
      c1[0],
      c1[1],
      c2[0],
      c2[1],
      xVec[0],
      xVec[1],
    ];
    const maxAbs = Math.max(4, ...coords.map((v) => Math.abs(v)));
    return Math.min(10, Math.max(5, Math.ceil(maxAbs * 1.2)));
  }, [b1, b2, c1, c2, xVec]);

  const visuals = useMemo(() => {
    const grids: BasisGrid2DSpec[] = [];
    const lines: Line2DSpec[] = [];
    const segments: Segment2DSpec[] = [];
    const vectors: Vector2DSpec[] = [];
    const handles: DraggableHandle2D[] = [];

    const showB = gridMode === 'B' || gridMode === 'BC';
    const showC = gridMode === 'C' || gridMode === 'BC';
    const showE = gridMode === 'E';

    if (showB) {
      if (!isBSingular) {
        grids.push({
          b1,
          b2,
          color: adaptGraphColor(pal.secondary, dark),
          lineWidth: gridMode === 'B' ? 1.3 : 1.0,
          count: 9,
        });
      } else {
        const dom =
          Math.hypot(b1[0], b1[1]) >= Math.hypot(b2[0], b2[1]) ? b1 : b2;
        if (Math.hypot(dom[0], dom[1]) > 1e-4) {
          lines.push({
            dir: dom,
            color: pal.error,
            dashed: true,
            width: 2.4,
            label: 'Hrunið 1D spann (B)!',
          });
        }
      }
    }

    if (showC) {
      if (!isCSingular) {
        grids.push({
          b1: c1,
          b2: c2,
          color: adaptGraphColor(pal.tertiary, dark),
          lineWidth: gridMode === 'C' ? 1.3 : 1.0,
          count: 9,
        });
      } else {
        const dom =
          Math.hypot(c1[0], c1[1]) >= Math.hypot(c2[0], c2[1]) ? c1 : c2;
        if (Math.hypot(dom[0], dom[1]) > 1e-4) {
          lines.push({
            dir: dom,
            color: pal.error,
            dashed: true,
            width: 2.4,
            label: 'Hrunið 1D spann (C)!',
          });
        }
      }
    }

    // Basis vectors
    if (showE) {
      vectors.push(
        { to: [1, 0], color: pal.primary, label: 'e₁', width: 2.6 },
        { to: [0, 1], color: pal.primary, label: 'e₂', width: 2.6 }
      );
      segments.push(
        {
          from: [xVec[0], 0],
          to: xVec,
          color: pal.primary,
          dashed: true,
          width: 1.8,
        },
        {
          from: [0, xVec[1]],
          to: xVec,
          color: pal.primary,
          dashed: true,
          width: 1.8,
        }
      );
    }

    if (showB) {
      vectors.push(
        { to: b1, color: pal.secondary, label: 'b₁', width: 2.8 },
        { to: b2, color: pal.secondary, label: 'b₂', width: 2.8 }
      );
      if (xB && !isBSingular) {
        const pB1 = scale2(b1, xB[0]);
        const pB2 = scale2(b2, xB[1]);
        segments.push(
          { from: [0, 0], to: pB1, color: pal.secondary, dashed: true, width: 1.8 },
          { from: pB1, to: xVec, color: pal.secondary, dashed: true, width: 1.8 },
          { from: pB2, to: xVec, color: pal.secondary, dashed: true, width: 1.5 }
        );
      }
      handles.push(
        {
          id: 'cob_b1',
          position: b1,
          color: pal.secondary,
          snap: 0.5,
          onDrag: (next) => {
            setCobPresetId('custom');
            setB1(next);
          },
        },
        {
          id: 'cob_b2',
          position: b2,
          color: pal.secondary,
          snap: 0.5,
          onDrag: (next) => {
            setCobPresetId('custom');
            setB2(next);
          },
        }
      );
    }

    if (showC) {
      vectors.push(
        {
          to: c1,
          color: pal.tertiary,
          label: 'c₁',
          width: 2.6,
          dashed: gridMode === 'BC',
        },
        {
          to: c2,
          color: pal.tertiary,
          label: 'c₂',
          width: 2.6,
          dashed: gridMode === 'BC',
        }
      );
      if (xC && !isCSingular && gridMode === 'C') {
        const pC1 = scale2(c1, xC[0]);
        const pC2 = scale2(c2, xC[1]);
        segments.push(
          { from: [0, 0], to: pC1, color: pal.tertiary, dashed: true, width: 1.8 },
          { from: pC1, to: xVec, color: pal.tertiary, dashed: true, width: 1.8 },
          { from: pC2, to: xVec, color: pal.tertiary, dashed: true, width: 1.5 }
        );
      }
      handles.push(
        {
          id: 'cob_c1',
          position: c1,
          color: pal.tertiary,
          snap: 0.5,
          onDrag: (next) => {
            setCobPresetId('custom');
            setC1(next);
          },
        },
        {
          id: 'cob_c2',
          position: c2,
          color: pal.tertiary,
          snap: 0.5,
          onDrag: (next) => {
            setCobPresetId('custom');
            setC2(next);
          },
        }
      );
    }

    // Physical vector x stays fixed in R^2 regardless of basis grid
    vectors.push({
      to: xVec,
      color: pal.target,
      label: 'x',
      width: 3.5,
      glow: true,
    });
    handles.push({
      id: 'cob_x',
      position: xVec,
      color: pal.target,
      snap: 0.5,
      onDrag: (next) => {
        setXVec(next);
      },
    });

    return { grids, lines, segments, vectors, handles };
  }, [
    gridMode,
    b1,
    b2,
    c1,
    c2,
    xVec,
    xB,
    xC,
    isBSingular,
    isCSingular,
    pal,
    dark,
    onPresetChange,
  ]);

  // Mode B derived calculations ([T]_B = P^{-1} B P)
  const tbP = useMemo(() => basisToMat2(tbB1, tbB2), [tbB1, tbB2]);
  const tbRes = useMemo(
    () => computeTransformInBasis2D(matB, tbP, 1e-4),
    [matB, tbP]
  );
  const tbImageX = useMemo<Vec2>(() => mulMat2Vec2(matB, tbX), [matB, tbX]);
  const tbXInB = useMemo<Vec2 | null>(
    () => (tbRes.PInv ? mulMat2Vec2(tbRes.PInv, tbX) : null),
    [tbRes.PInv, tbX]
  );
  const tbImageInB = useMemo<Vec2 | null>(
    () => (tbRes.PInv ? mulMat2Vec2(tbRes.PInv, tbImageX) : null),
    [tbRes.PInv, tbImageX]
  );

  const tbRange = useMemo(() => {
    const vals = [
      tbB1[0],
      tbB1[1],
      tbB2[0],
      tbB2[1],
      tbX[0],
      tbX[1],
      tbImageX[0],
      tbImageX[1],
    ];
    const maxAbs = Math.max(4, ...vals.map((v) => Math.abs(v)));
    return Math.min(12, Math.max(5, Math.ceil(maxAbs * 1.2)));
  }, [tbB1, tbB2, tbX, tbImageX]);

  const tbVisuals = useMemo(() => {
    const grids: BasisGrid2DSpec[] = [];
    const lines: Line2DSpec[] = [];
    const segments: Segment2DSpec[] = [];
    const vectors: Vector2DSpec[] = [];

    if (!tbRes.isSingular) {
      grids.push({
        b1: tbB1,
        b2: tbB2,
        color: adaptGraphColor(pal.secondary, dark),
        lineWidth: tbStep === 2 ? 0.75 : 1.25,
        count: 9,
      });
    } else {
      const dom =
        Math.hypot(tbB1[0], tbB1[1]) >= Math.hypot(tbB2[0], tbB2[1])
          ? tbB1
          : tbB2;
      if (Math.hypot(dom[0], dom[1]) > 1e-4) {
        lines.push({
          dir: dom,
          color: pal.error,
          dashed: true,
          width: 2.4,
          label: 'Hrunið 1D spann (B)!',
        });
      }
    }

    vectors.push(
      { to: tbB1, color: pal.secondary, label: 'b₁', width: 2.5 },
      { to: tbB2, color: pal.secondary, label: 'b₂', width: 2.5 }
    );

    if (tbXInB && !tbRes.isSingular && (tbStep === 1 || tbStep === null)) {
      const pX1 = scale2(tbB1, tbXInB[0]);
      const pX2 = scale2(tbB2, tbXInB[1]);
      segments.push(
        { from: [0, 0], to: pX1, color: pal.secondary, dashed: true, width: 1.7 },
        { from: pX1, to: tbX, color: pal.secondary, dashed: true, width: 1.7 },
        { from: pX2, to: tbX, color: pal.secondary, dashed: true, width: 1.4 }
      );
    }

    if (tbImageInB && !tbRes.isSingular && (tbStep === 3 || tbStep === null)) {
      const pY1 = scale2(tbB1, tbImageInB[0]);
      const pY2 = scale2(tbB2, tbImageInB[1]);
      segments.push(
        { from: [0, 0], to: pY1, color: pal.tertiary, dashed: true, width: 1.7 },
        { from: pY1, to: tbImageX, color: pal.tertiary, dashed: true, width: 1.7 },
        { from: pY2, to: tbImageX, color: pal.tertiary, dashed: true, width: 1.4 }
      );
    }

    vectors.push({
      to: tbX,
      color: pal.primary,
      label: 'x',
      width: tbStep === 1 ? 3.4 : 2.8,
      glow: tbStep === 1,
    });

    if (tbStep !== 1) {
      vectors.push(
        {
          from: tbX,
          to: tbImageX,
          color: tbStep === 2 ? pal.target : pal.dashed,
          label: tbStep === 2 ? 'T(x) = Bx' : undefined,
          dashed: true,
          width: tbStep === 2 ? 2.6 : 1.6,
        },
        {
          to: tbImageX,
          color: pal.target,
          label: 'T(x) = Bx',
          width: 3.4,
          glow: tbStep === 2 || tbStep === 3 || tbStep === null,
        }
      );
    }

    const handles: DraggableHandle2D[] = [
      {
        id: 'tb_b1',
        position: tbB1,
        color: pal.secondary,
        snap: 0.5,
        onDrag: (next) => {
          setTbPresetId('custom');
          setTbB1(next);
        },
      },
      {
        id: 'tb_b2',
        position: tbB2,
        color: pal.secondary,
        snap: 0.5,
        onDrag: (next) => {
          setTbPresetId('custom');
          setTbB2(next);
        },
      },
      {
        id: 'tb_x',
        position: tbX,
        color: pal.primary,
        snap: 0.5,
        onDrag: (next) => setTbX(next),
      },
    ];

    return { grids, lines, segments, vectors, handles };
  }, [tbB1, tbB2, tbX, tbImageX, tbXInB, tbImageInB, tbRes.isSingular, tbStep, pal, dark]);

  const tbStepCaption = useMemo(() => {
    if (tbStep === 1) {
      return tbXInB
        ? `Skref 1 (P): Úr B-hnitum [x]_B = (${fmtFracText(tbXInB[0])}, ${fmtFracText(tbXInB[1])})ᵀ yfir í venjulegan vigur x = (${fmtFracText(tbX[0])}, ${fmtFracText(tbX[1])})ᵀ.`
        : 'Skref 1 (P): Grunnur B verður að vera línulega óháður (det P ≠ 0).';
    }
    if (tbStep === 2) {
      return `Skref 2 (B): Fylkið B verkar á x í venjulegum hnitum: T(x) = Bx = (${fmtFracText(tbImageX[0])}, ${fmtFracText(tbImageX[1])})ᵀ.`;
    }
    if (tbStep === 3) {
      return tbImageInB
        ? `Skref 3 (P⁻¹): Lesum útkomuna Bx aftur á B-grindina: [T(x)]_B = P⁻¹Bx = (${fmtFracText(tbImageInB[0])}, ${fmtFracText(tbImageInB[1])})ᵀ.`
        : 'Skref 3 (P⁻¹): P⁻¹ er ekki til þegar det P = 0.';
    }
    return 'Beina leiðin yfir toppinn [T]_B = P⁻¹BP gefur sömu B-hnit og krókaleiðin P → B → P⁻¹!';
  }, [tbStep, tbXInB, tbX, tbImageX, tbImageInB]);

  const activeWalkCaption = useMemo(() => {
    if (walkStep === 1) {
      return xB
        ? `1. Byrjum í B-hnitum: [x]_B = (${fmtFracText(xB[0])}, ${fmtFracText(xB[1])})ᵀ lýsir sama vigrinum x með skrefum eftir b₁ og b₂.`
        : '1. Byrjum í B-hnitum (b₁, b₂ þurfa að vera línulega óháð til að B-hnitin séu til).';
    }
    if (walkStep === 2) {
      return `2. P_B færir okkur yfir í staðalgrunn (E): x = P_B[x]_B = (${fmtFracText(xVec[0])}, ${fmtFracText(xVec[1])})ᵀ.`;
    }
    if (walkStep === 3) {
      return xC
        ? `3. P_C⁻¹ umbreytir x yfir í C-hnit: [x]_C = P_C⁻¹x = (${fmtFracText(xC[0])}, ${fmtFracText(xC[1])})ᵀ.`
        : '3. P_C⁻¹ krefst þess að grunnur C sé línulega óháður (det P_C ≠ 0).';
    }
    return 'Sami eðlisfræðilegi vigurinn x (gulur) helst kyrr í rúminu þótt hnitatalan breytist milli grunnanna E, B og C.';
  }, [walkStep, xB, xVec, xC]);

  return (
    <div className="space-y-3">
      {/* Top Studio Mode Switcher + Mode-Specific Presets */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/70 p-2">
        <div className="inline-flex flex-wrap rounded-lg bg-slate-200/80 dark:bg-slate-950 p-0.5 border border-slate-300/60 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setStudioMode('vectors')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold transition ${
              studioMode === 'vectors'
                ? 'bg-indigo-600 text-white shadow-2xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <ArrowLeftRight className="h-3.5 w-3.5" />
            <span>Hnitaskipti vigurs (B ↔ E ↔ C)</span>
          </button>
          <button
            type="button"
            onClick={() => setStudioMode('transform')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold transition ${
              studioMode === 'transform'
                ? 'bg-indigo-600 text-white shadow-2xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Vörpun í grunni B ([T]_B = P⁻¹ B P)</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {studioMode === 'vectors'
            ? COB_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setCobPresetId(p.id)}
                  title={p.tooltip}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-bold border transition ${
                    activeCobPresetId === p.id
                      ? 'bg-indigo-600 text-white border-indigo-500'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-indigo-400'
                  }`}
                >
                  {p.label}
                </button>
              ))
            : TB_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSelectTbPreset(p)}
                  title={p.tooltip}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-bold border transition ${
                    tbPresetId === p.id
                      ? 'bg-indigo-600 text-white border-indigo-500'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-indigo-400'
                  }`}
                >
                  {p.label}
                </button>
              ))}
        </div>
      </div>

      {studioMode === 'transform' ? (
        /* ==========================================
           MODE B: TRANSFORMATION IN BASIS B ([T]_B = P^{-1} B P)
           ========================================== */
        <div className="space-y-3">
          {tbRes.isSingular && (
            <div className="rounded-xl border border-rose-500/60 bg-rose-500/15 px-3.5 py-2.5 flex items-center gap-2.5 text-xs font-bold text-rose-800 dark:text-rose-200">
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-500" />
              <span>
                Ekki grunnur! Dálkar P eru línulega háðir (det P = 0).
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* LEFT COLUMN (7/12): 3-Step Toggle + Plane2D + 4 Readout Chips */}
            <div className="lg:col-span-7 space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                {(
                  [
                    [1, 'Skref 1: P (úr B-hnitum í venjuleg hnit)'],
                    [2, 'Skref 2: B (beita vörpuninni T)'],
                    [3, 'Skref 3: P⁻¹ (lesa útkomu í B-hnitum)'],
                  ] as const
                ).map(([s, lbl]) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setTbStep((prev) => (prev === s ? null : s))}
                    className={`rounded-xl py-1.5 px-2.5 text-[11px] font-bold border transition text-left sm:text-center ${
                      tbStep === s
                        ? 'bg-indigo-600 text-white border-indigo-500 shadow-2xs'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-indigo-400'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>

              <Plane2D
                range={tbRange}
                dark={dark}
                faintStandardGrid={tbStep !== 2}
                customGrids={tbVisuals.grids}
                lines={tbVisuals.lines}
                segments={tbVisuals.segments}
                vectors={tbVisuals.vectors}
                draggableHandles={tbVisuals.handles}
                helperHint="Dragðu x (bláan) eða grunnvigrana b₁, b₂ á myndinni · Shift fyrir fínstillingu"
                className="h-[385px] xl:h-[440px]"
              />

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 px-3 py-2">
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    <MathTex tex="[\mathbf{x}]_{\mathcal{B}}" />
                  </div>
                  <div
                    className="mt-0.5 font-mono text-xs font-extrabold"
                    style={{ color: tbRes.isSingular ? pal.error : pal.secondary }}
                  >
                    {tbXInB && !tbRes.isSingular
                      ? `(${fmtFracText(tbXInB[0])}, ${fmtFracText(tbXInB[1])})ᵀ`
                      : 'Óskilgreint'}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 px-3 py-2">
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    <MathTex tex="\mathbf{x} = P[\mathbf{x}]_{\mathcal{B}}" />
                  </div>
                  <div
                    className="mt-0.5 font-mono text-xs font-extrabold"
                    style={{ color: pal.primary }}
                  >
                    ({fmtFracText(tbX[0])}, {fmtFracText(tbX[1])})ᵀ
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 px-3 py-2">
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    <MathTex tex="T(\mathbf{x}) = B\mathbf{x}" />
                  </div>
                  <div
                    className="mt-0.5 font-mono text-xs font-extrabold"
                    style={{ color: pal.target }}
                  >
                    ({fmtFracText(tbImageX[0])}, {fmtFracText(tbImageX[1])})ᵀ
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 px-3 py-2">
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    <MathTex tex="[T(\mathbf{x})]_{\mathcal{B}}" />
                  </div>
                  <div
                    className="mt-0.5 font-mono text-xs font-extrabold"
                    style={{ color: tbRes.isSingular ? pal.error : pal.tertiary }}
                  >
                    {tbImageInB && !tbRes.isSingular
                      ? `(${fmtFracText(tbImageInB[0])}, ${fmtFracText(tbImageInB[1])})ᵀ`
                      : 'Óskilgreint'}
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN (5/12): Commutative Square + [T]_B Formula + Editable Inputs */}
            <div className="lg:col-span-5 space-y-3 lg:max-h-[640px] lg:overflow-y-auto pr-0.5">
              {/* Commutative Square SVG */}
              <section className="rounded-xl border border-indigo-500/30 bg-white dark:bg-slate-900/90 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-indigo-700 dark:text-indigo-300">
                    Víxlferningur: <MathTex tex="[T]_{\mathcal{B}} = P^{-1} B P" />
                  </span>
                  {tbRes.isDiagonal && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/35 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                      Hornalínufylki ✓
                    </span>
                  )}
                </div>

                <svg
                  viewBox="0 0 360 155"
                  className="w-full h-auto rounded-lg bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800"
                  role="img"
                  aria-label="Víxlferningur fyrir [T]_B = P^-1 B P"
                >
                  <defs>
                    <marker
                      id="tbArrowMuted"
                      markerWidth="7"
                      markerHeight="7"
                      refX="6"
                      refY="3.5"
                      orient="auto"
                    >
                      <path d="M0,0 L7,3.5 L0,7 z" fill={dark ? '#64748b' : '#475569'} />
                    </marker>
                    <marker
                      id="tbArrowActive"
                      markerWidth="8"
                      markerHeight="8"
                      refX="6.5"
                      refY="4"
                      orient="auto"
                    >
                      <path d="M0,0 L8,4 L0,8 z" fill={pal.target} />
                    </marker>
                  </defs>

                  {/* Top direct arrow: [x]_B -> [T(x)]_B */}
                  <line
                    x1="126"
                    y1="30"
                    x2="230"
                    y2="30"
                    stroke={tbStep === null ? pal.primary : dark ? '#64748b' : '#475569'}
                    strokeWidth={tbStep === null ? 2.5 : 1.6}
                    strokeDasharray={tbStep === null ? undefined : '4 3'}
                    markerEnd="url(#tbArrowMuted)"
                  />
                  <text
                    x="180"
                    y="21"
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="700"
                    fill={pal.primary}
                  >
                    [T]_B = P⁻¹ B P
                  </text>

                  {/* Left vertical arrow: [x]_B -> x (P) */}
                  <line
                    x1="72"
                    y1="50"
                    x2="72"
                    y2="102"
                    stroke={tbStep === 1 ? pal.target : dark ? '#64748b' : '#475569'}
                    strokeWidth={tbStep === 1 ? 2.8 : 1.8}
                    markerEnd={
                      tbStep === 1 ? 'url(#tbArrowActive)' : 'url(#tbArrowMuted)'
                    }
                  />
                  <text
                    x="57"
                    y="80"
                    textAnchor="end"
                    fontSize="11"
                    fontWeight="700"
                    fill={tbStep === 1 ? pal.target : pal.secondary}
                  >
                    1. P
                  </text>

                  {/* Bottom horizontal arrow: x -> Bx (B) */}
                  <line
                    x1="126"
                    y1="123"
                    x2="230"
                    y2="123"
                    stroke={tbStep === 2 ? pal.target : dark ? '#64748b' : '#475569'}
                    strokeWidth={tbStep === 2 ? 2.8 : 1.8}
                    markerEnd={
                      tbStep === 2 ? 'url(#tbArrowActive)' : 'url(#tbArrowMuted)'
                    }
                  />
                  <text
                    x="180"
                    y="114"
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="700"
                    fill={tbStep === 2 ? pal.target : pal.primary}
                  >
                    2. B
                  </text>

                  {/* Right vertical arrow: Bx -> [T(x)]_B (P^-1) */}
                  <line
                    x1="288"
                    y1="104"
                    x2="288"
                    y2="52"
                    stroke={tbStep === 3 ? pal.target : dark ? '#64748b' : '#475569'}
                    strokeWidth={tbStep === 3 ? 2.8 : 1.8}
                    markerEnd={
                      tbStep === 3 ? 'url(#tbArrowActive)' : 'url(#tbArrowMuted)'
                    }
                  />
                  <text
                    x="302"
                    y="80"
                    textAnchor="start"
                    fontSize="11"
                    fontWeight="700"
                    fill={tbStep === 3 ? pal.target : pal.tertiary}
                  >
                    3. P⁻¹
                  </text>

                  {/* Top-Left Node: [x]_B */}
                  <rect
                    x="20"
                    y="14"
                    width="104"
                    height="32"
                    rx="8"
                    fill={dark ? '#0f172a' : '#ffffff'}
                    stroke={tbStep === 1 ? pal.target : pal.secondary}
                    strokeWidth={tbStep === 1 ? 2.3 : 1.5}
                  />
                  <text
                    x="72"
                    y="34"
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="700"
                    fill={dark ? '#f8fafc' : '#0f172a'}
                  >
                    [x]_B
                  </text>

                  {/* Top-Right Node: [T(x)]_B */}
                  <rect
                    x="236"
                    y="14"
                    width="104"
                    height="32"
                    rx="8"
                    fill={dark ? '#0f172a' : '#ffffff'}
                    stroke={tbStep === 3 ? pal.target : pal.tertiary}
                    strokeWidth={tbStep === 3 ? 2.3 : 1.5}
                  />
                  <text
                    x="288"
                    y="34"
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="700"
                    fill={dark ? '#f8fafc' : '#0f172a'}
                  >
                    [T(x)]_B
                  </text>

                  {/* Bottom-Left Node: x */}
                  <rect
                    x="20"
                    y="107"
                    width="104"
                    height="32"
                    rx="8"
                    fill={dark ? '#0f172a' : '#ffffff'}
                    stroke={tbStep === 1 || tbStep === 2 ? pal.target : pal.primary}
                    strokeWidth={tbStep === 1 || tbStep === 2 ? 2.3 : 1.5}
                  />
                  <text
                    x="72"
                    y="127"
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="700"
                    fill={dark ? '#f8fafc' : '#0f172a'}
                  >
                    x (í E)
                  </text>

                  {/* Bottom-Right Node: Bx */}
                  <rect
                    x="236"
                    y="107"
                    width="104"
                    height="32"
                    rx="8"
                    fill={dark ? '#0f172a' : '#ffffff'}
                    stroke={tbStep === 2 || tbStep === 3 ? pal.target : pal.target}
                    strokeWidth={tbStep === 2 || tbStep === 3 ? 2.3 : 1.5}
                  />
                  <text
                    x="288"
                    y="127"
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="700"
                    fill={dark ? '#f8fafc' : '#0f172a'}
                  >
                    T(x) = Bx
                  </text>
                </svg>

                <p className="text-[11px] leading-snug text-slate-600 dark:text-slate-300">
                  {tbStepCaption}
                </p>
              </section>

              {/* Live [T]_B = P^{-1} B P Formula & Verification Card */}
              <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-3.5 space-y-2.5 text-xs">
                <div className="font-extrabold text-slate-800 dark:text-slate-100">
                  Útreikningur: <MathTex tex="[T]_{\mathcal{B}} = P^{-1} B P" />
                </div>

                {tbRes.PInv && tbRes.TB ? (
                  <div className="space-y-2 overflow-x-auto">
                    <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 p-2">
                      <MathTex
                        tex={`P = ${texMatFrac(tbRes.P)}, \\quad B = ${texMatFrac(matB)}, \\quad P^{-1} = ${texMatFrac(tbRes.PInv)}`}
                        block
                      />
                    </div>
                    <div className="rounded-lg border border-emerald-500/35 bg-emerald-500/[0.07] p-2 space-y-1">
                      <MathTex
                        tex={`[T]_{\\mathcal{B}} = P^{-1} B P = ${texMatFrac(tbRes.TB)}`}
                        block
                      />
                      {tbXInB && tbImageInB && (
                        <MathTex
                          tex={`[T]_{\\mathcal{B}}[\\mathbf{x}]_{\\mathcal{B}} = ${texMatFrac(tbRes.TB)}${texColFrac(tbXInB)} = ${texColFrac(tbImageInB)} = [T(\\mathbf{x})]_{\\mathcal{B}} \\;\\checkmark`}
                          block
                        />
                      )}
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-rose-500">
                    Grunnur <MathTex tex="\mathcal{B}" /> er línulega háður (<MathTex tex="\det P = 0" />).
                  </p>
                )}

                <div
                  className={`rounded-lg border px-2.5 py-2 text-[11px] leading-relaxed ${
                    tbRes.isDiagonal
                      ? 'border-emerald-500/45 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200'
                      : 'border-indigo-500/30 bg-indigo-500/[0.06] text-indigo-900 dark:text-indigo-200'
                  }`}
                >
                  <MathText
                    text={
                      tbRes.isDiagonal
                        ? '✓ **Hornalínufylki komið!** Þegar dálkar $P$ eru eiginvigrar $B$ verður $[T]_{\\mathcal{B}}$ einfalt hornalínufylki $D$ (sjá Módúl 4).'
                        : '**Brú í Módúl 4:** Þegar dálkar $P$ eru eiginvigrar $B$ verður $[T]_{\\mathcal{B}}$ einfalt hornalínufylki $D$!'
                    }
                  />
                </div>
              </section>

              {/* Editable Basis B, Matrix B & Vector x */}
              <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 p-3.5 space-y-2 text-xs">
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[11px]" style={{ color: pal.secondary }}>
                      Grunnur <MathTex tex="\mathcal{B} = \{\mathbf{b}_1, \mathbf{b}_2\}" /> (dálkar <MathTex tex="P" />)
                    </span>
                    <span className={`font-mono text-[10px] font-bold ${tbRes.isSingular ? 'text-rose-500' : 'text-emerald-600 dark:text-emerald-400'}`}>
                      det P = {fmtFracText(tbRes.detP)}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1">
                      <span className="font-mono text-[11px] text-slate-500">b₁=</span>
                      <NumericCell
                        value={tbB1[0]}
                        ariaLabel="tb b1 x"
                        onCommit={(v) => {
                          setTbPresetId('custom');
                          setTbB1([v, tbB1[1]]);
                        }}
                      />
                      <NumericCell
                        value={tbB1[1]}
                        ariaLabel="tb b1 y"
                        onCommit={(v) => {
                          setTbPresetId('custom');
                          setTbB1([tbB1[0], v]);
                        }}
                      />
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="font-mono text-[11px] text-slate-500">b₂=</span>
                      <NumericCell
                        value={tbB2[0]}
                        ariaLabel="tb b2 x"
                        onCommit={(v) => {
                          setTbPresetId('custom');
                          setTbB2([v, tbB2[1]]);
                        }}
                      />
                      <NumericCell
                        value={tbB2[1]}
                        ariaLabel="tb b2 y"
                        onCommit={(v) => {
                          setTbPresetId('custom');
                          setTbB2([tbB2[0], v]);
                        }}
                      />
                    </div>
                  </div>
                </div>

                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5 space-y-1.5">
                  <div className="font-bold text-[11px] text-indigo-600 dark:text-indigo-400">
                    Vörpunarfylki <MathTex tex="B" /> (<MathTex tex="T(\mathbf{x}) = B\mathbf{x}" />)
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 max-w-[140px]">
                    <NumericCell
                      value={matB[0][0]}
                      ariaLabel="B 11"
                      onCommit={(v) => {
                        setTbPresetId('custom');
                        setMatB([[v, matB[0][1]], [...matB[1]]]);
                      }}
                    />
                    <NumericCell
                      value={matB[0][1]}
                      ariaLabel="B 12"
                      onCommit={(v) => {
                        setTbPresetId('custom');
                        setMatB([[matB[0][0], v], [...matB[1]]]);
                      }}
                    />
                    <NumericCell
                      value={matB[1][0]}
                      ariaLabel="B 21"
                      onCommit={(v) => {
                        setTbPresetId('custom');
                        setMatB([[...matB[0]], [v, matB[1][1]]]);
                      }}
                    />
                    <NumericCell
                      value={matB[1][1]}
                      ariaLabel="B 22"
                      onCommit={(v) => {
                        setTbPresetId('custom');
                        setMatB([[...matB[0]], [matB[1][0], v]]);
                      }}
                    />
                  </div>
                </div>

                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 py-2 flex items-center justify-between gap-2">
                  <span className="font-bold text-[11px]" style={{ color: pal.primary }}>
                    Inntaksvigur <MathTex tex="\mathbf{x} = (x_1, x_2)" />
                  </span>
                  <div className="flex items-center gap-1">
                    <NumericCell
                      value={tbX[0]}
                      ariaLabel="tb x1"
                      onCommit={(v) => setTbX([v, tbX[1]])}
                    />
                    <NumericCell
                      value={tbX[1]}
                      ariaLabel="tb x2"
                      onCommit={(v) => setTbX([tbX[0], v])}
                    />
                  </div>
                </div>
              </section>
            </div>
          </div>
        </div>
      ) : (
        /* ==========================================
           MODE A: VECTOR COORDINATE CHANGES (B <-> E <-> C)
           ========================================== */
        <>
          {(isBSingular || isCSingular) && (
        <div className="rounded-xl border border-rose-500/60 bg-rose-500/15 px-3.5 py-2.5 flex items-center gap-2.5 text-xs font-bold text-rose-800 dark:text-rose-200">
          <AlertTriangle className="h-4 w-4 shrink-0 text-rose-500" />
          <span>
            Ekki grunnur! Dálkar eru línulega háðir (det = 0):{' '}
            {isBSingular && isCSingular
              ? 'Bæði B og C eru línulega háð.'
              : isBSingular
              ? 'Grunnur B hefur det P_B = 0.'
              : 'Grunnur C hefur det P_C = 0.'}
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* LEFT COLUMN (7/12): Multi-Grid Canvas & Live Coordinate Chips */}
        <div className="lg:col-span-7 space-y-2.5">
          {/* Grid Toggle Pill Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100/90 dark:bg-slate-900 p-1">
              {(
                [
                  ['E', 'Venjulegur grunnur (E)'],
                  ['B', 'Grunnur B'],
                  ['C', 'Grunnur C'],
                  ['BC', 'Sýna bæði B og C'],
                ] as const
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => {
                    setGridMode(mode);
                    setWalkStep(null);
                  }}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                    gridMode === mode
                      ? 'bg-white dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <Grid className="h-3 w-3 opacity-75" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>

          <Plane2D
            range={canvasRange}
            dark={dark}
            faintStandardGrid={gridMode !== 'E'}
            customGrids={visuals.grids}
            lines={visuals.lines}
            segments={visuals.segments}
            vectors={visuals.vectors}
            draggableHandles={visuals.handles}
            helperHint="Dragðu x (gulan) eða grunnvigrana b₁, b₂, c₁, c₂ beint á myndinni · Shift fyrir fínstillingu"
            className="h-[385px] xl:h-[440px]"
          />

          {/* 3 Live Coordinate Readout Chips */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 px-3 py-2">
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Staðalhnit <MathTex tex="[\mathbf{x}]_{\mathcal{E}}" />
              </div>
              <div
                className="mt-0.5 font-mono text-xs font-extrabold"
                style={{ color: pal.target }}
              >
                ({fmtFracText(xVec[0])}, {fmtFracText(xVec[1])})ᵀ
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 px-3 py-2">
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <MathTex tex="[\mathbf{x}]_{\mathcal{B}} = P_{\mathcal{B}}^{-1}\mathbf{x}" />
              </div>
              <div
                className="mt-0.5 font-mono text-xs font-extrabold"
                style={{ color: isBSingular ? pal.error : pal.secondary }}
              >
                {xB && !isBSingular
                  ? `(${fmtFracText(xB[0])}, ${fmtFracText(xB[1])})ᵀ`
                  : 'Óskilgreint (det=0)'}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 px-3 py-2">
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <MathTex tex="[\mathbf{x}]_{\mathcal{C}} = P_{\mathcal{C}\leftarrow\mathcal{B}}[\mathbf{x}]_{\mathcal{B}}" />
              </div>
              <div
                className="mt-0.5 font-mono text-xs font-extrabold"
                style={{ color: isCSingular ? pal.error : pal.tertiary }}
              >
                {xC && !isCSingular
                  ? `(${fmtFracText(xC[0])}, ${fmtFracText(xC[1])})ᵀ`
                  : 'Óskilgreint (det=0)'}
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN (5/12): Bridge Triangle + Editable Bases + Dual Exam Solver */}
        <div className="lg:col-span-5 space-y-3 lg:max-h-[640px] lg:overflow-y-auto pr-0.5">
          {/* B. Interactive "Hnitaskiptaþríhyrningur" (Bridge Diagram) */}
          <section className="rounded-xl border border-indigo-500/30 bg-white dark:bg-slate-900/90 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-indigo-700 dark:text-indigo-300">
                <ArrowLeftRight className="h-3.5 w-3.5" />
                <span>Hnitaskiptaþríhyrningur (Fyrirlestur 15)</span>
              </div>
            </div>

            {/* Interactive SVG Bridge Diagram */}
            <svg
              viewBox="0 0 360 165"
              className="w-full h-auto rounded-lg bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800"
              role="img"
              aria-label="Hnitaskiptaþríhyrningur milli B, E og C"
            >
              <defs>
                <marker
                  id="cobArrowMuted"
                  markerWidth="7"
                  markerHeight="7"
                  refX="6"
                  refY="3.5"
                  orient="auto"
                >
                  <path d="M0,0 L7,3.5 L0,7 z" fill={dark ? '#64748b' : '#475569'} />
                </marker>
                <marker
                  id="cobArrowActive"
                  markerWidth="8"
                  markerHeight="8"
                  refX="6.5"
                  refY="4"
                  orient="auto"
                >
                  <path d="M0,0 L8,4 L0,8 z" fill={pal.target} />
                </marker>
              </defs>

              {/* Left-to-Top Arrow: B -> E (P_B) */}
              <line
                x1="92"
                y1="102"
                x2="146"
                y2="49"
                stroke={walkStep === 2 ? pal.target : dark ? '#64748b' : '#475569'}
                strokeWidth={walkStep === 2 ? 2.8 : 1.8}
                markerEnd={
                  walkStep === 2 ? 'url(#cobArrowActive)' : 'url(#cobArrowMuted)'
                }
              />
              <text
                x="103"
                y="67"
                fontSize="11"
                fontWeight="700"
                fill={walkStep === 2 ? pal.target : pal.secondary}
              >
                P_B
              </text>

              {/* Top-to-Right Arrow: E -> C (P_C^-1) */}
              <line
                x1="214"
                y1="49"
                x2="268"
                y2="102"
                stroke={walkStep === 3 ? pal.target : dark ? '#64748b' : '#475569'}
                strokeWidth={walkStep === 3 ? 2.8 : 1.8}
                markerEnd={
                  walkStep === 3 ? 'url(#cobArrowActive)' : 'url(#cobArrowMuted)'
                }
              />
              <text
                x="246"
                y="67"
                fontSize="11"
                fontWeight="700"
                fill={walkStep === 3 ? pal.target : pal.tertiary}
              >
                P_C⁻¹
              </text>

              {/* Bottom Direct Arrow: B -> C (P_{C<-B} = P_C^-1 P_B) */}
              <line
                x1="120"
                y1="120"
                x2="236"
                y2="120"
                stroke={walkStep === null ? pal.primary : dark ? '#64748b' : '#475569'}
                strokeWidth={walkStep === null ? 2.3 : 1.5}
                strokeDasharray={walkStep === null ? undefined : '4 3'}
                markerEnd="url(#cobArrowMuted)"
              />
              <text
                x="180"
                y="112"
                textAnchor="middle"
                fontSize="10.5"
                fontWeight="700"
                fill={pal.primary}
              >
                P_(C←B) = P_C⁻¹ P_B
              </text>
              <text
                x="180"
                y="153"
                textAnchor="middle"
                fontSize="9.5"
                fontWeight="600"
                fill={dark ? '#94a3b8' : '#64748b'}
              >
                Til baka: P_(B←C) = P_B⁻¹ P_C
              </text>

              {/* Top Center Node: E */}
              <rect
                x="128"
                y="12"
                width="104"
                height="34"
                rx="9"
                fill={
                  walkStep === 2
                    ? dark
                      ? '#1e293b'
                      : '#fef3c7'
                    : dark
                    ? '#0f172a'
                    : '#ffffff'
                }
                stroke={walkStep === 2 ? pal.target : pal.primary}
                strokeWidth={walkStep === 2 ? 2.4 : 1.5}
              />
              <text
                x="180"
                y="33"
                textAnchor="middle"
                fontSize="11"
                fontWeight="700"
                fill={dark ? '#f8fafc' : '#0f172a'}
              >
                E: x = [x]_E
              </text>

              {/* Bottom Left Node: B */}
              <rect
                x="14"
                y="103"
                width="104"
                height="34"
                rx="9"
                fill={
                  walkStep === 1
                    ? dark
                      ? '#064e3b'
                      : '#d1fae5'
                    : dark
                    ? '#0f172a'
                    : '#ffffff'
                }
                stroke={walkStep === 1 ? pal.target : pal.secondary}
                strokeWidth={walkStep === 1 ? 2.4 : 1.5}
              />
              <text
                x="66"
                y="124"
                textAnchor="middle"
                fontSize="11"
                fontWeight="700"
                fill={dark ? '#f8fafc' : '#0f172a'}
              >
                B: [x]_B
              </text>

              {/* Bottom Right Node: C */}
              <rect
                x="242"
                y="103"
                width="104"
                height="34"
                rx="9"
                fill={
                  walkStep === 3
                    ? dark
                      ? '#4c1d95'
                      : '#ede9fe'
                    : dark
                    ? '#0f172a'
                    : '#ffffff'
                }
                stroke={walkStep === 3 ? pal.target : pal.tertiary}
                strokeWidth={walkStep === 3 ? 2.4 : 1.5}
              />
              <text
                x="294"
                y="124"
                textAnchor="middle"
                fontSize="11"
                fontWeight="700"
                fill={dark ? '#f8fafc' : '#0f172a'}
              >
                C: [x]_C
              </text>
            </svg>

            {/* 3-Step Walkthrough Buttons */}
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  [1, '1. Byrja í B'],
                  [2, '2. Fara í E (P_B)'],
                  [3, '3. Fara í C (P_C⁻¹)'],
                ] as const
              ).map(([s, lbl]) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => handleToggleWalkStep(s)}
                  className={`rounded-lg py-1.5 px-1.5 text-[11px] font-bold border transition ${
                    walkStep === s
                      ? 'bg-indigo-600 text-white border-indigo-500 shadow-2xs'
                      : 'bg-slate-50 dark:bg-slate-950/70 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-indigo-400'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>

            <p className="text-[11px] leading-snug text-slate-600 dark:text-slate-300">
              {activeWalkCaption}
            </p>
          </section>

          {/* C. Editable Bases B & C + Vector x */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-800 dark:text-slate-100">
                <Compass className="h-3.5 w-3.5 text-indigo-500" />
                <span>Breyta grunnum B, C og vigri x</span>
              </span>
            </div>

            <div className="space-y-2 text-xs">
              {/* Basis B row */}
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span
                    className="font-bold text-[11px]"
                    style={{ color: pal.secondary }}
                  >
                    Grunnur <MathTex tex="\mathcal{B} = \{\mathbf{b}_1, \mathbf{b}_2\}" />
                  </span>
                  <span
                    className={`font-mono text-[10px] font-bold ${
                      isBSingular ? 'text-rose-500' : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    det P_B = {fmtFracText(detPB)}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1">
                    <span className="font-mono text-[11px] text-slate-500">b₁=</span>
                    <NumericCell
                      value={b1[0]}
                      ariaLabel="b1 x"
                      onCommit={(v) => {
                        setCobPresetId('custom');
                        setB1([v, b1[1]]);
                      }}
                    />
                    <NumericCell
                      value={b1[1]}
                      ariaLabel="b1 y"
                      onCommit={(v) => {
                        setCobPresetId('custom');
                        setB1([b1[0], v]);
                      }}
                    />
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="font-mono text-[11px] text-slate-500">b₂=</span>
                    <NumericCell
                      value={b2[0]}
                      ariaLabel="b2 x"
                      onCommit={(v) => {
                        setCobPresetId('custom');
                        setB2([v, b2[1]]);
                      }}
                    />
                    <NumericCell
                      value={b2[1]}
                      ariaLabel="b2 y"
                      onCommit={(v) => {
                        setCobPresetId('custom');
                        setB2([b2[0], v]);
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Basis C row */}
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span
                    className="font-bold text-[11px]"
                    style={{ color: pal.tertiary }}
                  >
                    Grunnur <MathTex tex="\mathcal{C} = \{\mathbf{c}_1, \mathbf{c}_2\}" />
                  </span>
                  <span
                    className={`font-mono text-[10px] font-bold ${
                      isCSingular ? 'text-rose-500' : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    det P_C = {fmtFracText(detPC)}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1">
                    <span className="font-mono text-[11px] text-slate-500">c₁=</span>
                    <NumericCell
                      value={c1[0]}
                      ariaLabel="c1 x"
                      onCommit={(v) => {
                        setCobPresetId('custom');
                        setC1([v, c1[1]]);
                      }}
                    />
                    <NumericCell
                      value={c1[1]}
                      ariaLabel="c1 y"
                      onCommit={(v) => {
                        setCobPresetId('custom');
                        setC1([c1[0], v]);
                      }}
                    />
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="font-mono text-[11px] text-slate-500">c₂=</span>
                    <NumericCell
                      value={c2[0]}
                      ariaLabel="c2 x"
                      onCommit={(v) => {
                        setCobPresetId('custom');
                        setC2([v, c2[1]]);
                      }}
                    />
                    <NumericCell
                      value={c2[1]}
                      ariaLabel="c2 y"
                      onCommit={(v) => {
                        setCobPresetId('custom');
                        setC2([c2[0], v]);
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Vector x row */}
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 py-2 flex items-center justify-between gap-2">
                <span className="font-bold text-[11px]" style={{ color: pal.target }}>
                  Vigur <MathTex tex="\mathbf{x} = (x_1, x_2)" />
                </span>
                <div className="flex items-center gap-1">
                  <NumericCell
                    value={xVec[0]}
                    ariaLabel="x1"
                    onCommit={(v) => setXVec([v, xVec[1]])}
                  />
                  <NumericCell
                    value={xVec[1]}
                    ariaLabel="x2"
                    onCommit={(v) => setXVec([xVec[0], v])}
                  />
                </div>
              </div>
            </div>
          </section>

          {/* D. Live Dual-Method Exam Solver Card */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-3.5 space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900 dark:text-white">
              <GraduationCap className="h-4 w-4 text-indigo-500" />
              <span>Hvernig leysi ég þetta á prófi?</span>
            </div>

            <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 dark:bg-slate-950 p-1 border border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setSolverMethod('inverse')}
                className={`rounded-md py-1.5 px-2 text-[11px] font-bold transition ${
                  solverMethod === 'inverse'
                    ? 'bg-white dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Aðferð A: P_C⁻¹ P_B
              </button>
              <button
                type="button"
                onClick={() => setSolverMethod('gauss')}
                className={`rounded-md py-1.5 px-2 text-[11px] font-bold transition ${
                  solverMethod === 'gauss'
                    ? 'bg-white dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Aðferð B: [P_C | P_B]
              </button>
            </div>

            {isCSingular ? (
              <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-800 dark:text-rose-200">
                Ekki er hægt að reikna <MathTex tex="P_{\mathcal{C}\leftarrow\mathcal{B}}" /> því dálkar{' '}
                <MathTex tex="P_{\mathcal{C}}" /> eru línulega háðir (<MathTex tex="\det P_{\mathcal{C}} = 0" />).
              </div>
            ) : solverMethod === 'inverse' ? (
              <div className="space-y-2 text-xs">
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 p-2.5 space-y-1 overflow-x-auto">
                  <div className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                    1. Skrifa <MathTex tex="P_{\mathcal{B}}" /> og <MathTex tex="P_{\mathcal{C}}" /> (grunnvigrar sem dálkar):
                  </div>
                  <MathTex
                    tex={`P_{\\mathcal{B}} = ${texMatFrac(PB)}, \\qquad P_{\\mathcal{C}} = ${texMatFrac(PC)}`}
                    block
                  />
                </div>

                {coordTransform.PCInv && (
                  <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 p-2.5 space-y-1 overflow-x-auto">
                    <div className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                      2. Reikna <MathTex tex="P_{\mathcal{C}}^{-1}" /> með 2×2 andhverfuformúlunni (<MathTex tex={`\\det P_{\\mathcal{C}} = ${fmtFracTex(detPC)}`} />):
                    </div>
                    <MathTex
                      tex={`P_{\\mathcal{C}}^{-1} = ${fmtScaleFactorTex(1 / detPC)}\\begin{bmatrix} ${fmtFracTex(PC[1][1])} & ${fmtFracTex(-PC[0][1])} \\\\ ${fmtFracTex(-PC[1][0])} & ${fmtFracTex(PC[0][0])} \\end{bmatrix} = ${texMatFrac(coordTransform.PCInv)}`}
                      block
                    />
                  </div>
                )}

                {coordTransform.P_C_from_B && coordTransform.PCInv && (
                  <div className="rounded-lg border border-emerald-500/35 bg-emerald-500/[0.07] p-2.5 space-y-1.5 overflow-x-auto">
                    <div className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>
                        3. Margfalda <MathTex tex="P_{\mathcal{C}\leftarrow\mathcal{B}} = P_{\mathcal{C}}^{-1}P_{\mathcal{B}}" /> og sannreyna:
                      </span>
                    </div>
                    <MathTex
                      tex={`P_{\\mathcal{C}\\leftarrow\\mathcal{B}} = ${texMatFrac(coordTransform.PCInv)}${texMatFrac(PB)} = ${texMatFrac(coordTransform.P_C_from_B)}`}
                      block
                    />
                    {xB && xCViaP && !isBSingular && (
                      <MathTex
                        tex={`P_{\\mathcal{C}\\leftarrow\\mathcal{B}}[\\mathbf{x}]_{\\mathcal{B}} = ${texMatFrac(coordTransform.P_C_from_B)}${texColFrac(xB)} = ${texColFrac(xCViaP)} = [\\mathbf{x}]_{\\mathcal{C}} \\;\\checkmark`}
                        block
                      />
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-2 text-xs">
                <div className="rounded-lg border border-amber-500/35 bg-amber-500/10 p-2.5 text-[11px] leading-relaxed text-amber-900 dark:text-amber-200">
                  <MathText
                    text={
                      '**Prófregla (hraðasta aðferðin fyrir $3\\times 3$):** Settu **markgrunninn $\\mathcal{C}$ vinstra megin** og radðeyddu $[P_{\\mathcal{C}} \\mid P_{\\mathcal{B}}] \\sim [I \\mid P_{\\mathcal{C}\\leftarrow\\mathcal{B}}]$ án þess að finna $P_{\\mathcal{C}}^{-1}$ sérstaklega!'
                    }
                  />
                </div>

                {gaussSteps && (
                  <div className="space-y-1.5">
                    {gaussSteps.map((st, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 px-2.5 py-2 overflow-x-auto space-y-1"
                      >
                        <div className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
                          <MathTex tex={st.opTex} />
                        </div>
                        <MathTex tex={texMatFrac(st.matrix, 2)} block />
                      </div>
                    ))}
                    {coordTransform.P_C_from_B && (
                      <div className="rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-2 text-center overflow-x-auto">
                        <MathTex
                          tex={`P_{\\mathcal{C}\\leftarrow\\mathcal{B}} = ${texMatFrac(coordTransform.P_C_from_B)}`}
                          block
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      </div>
        </>
      )}
    </div>
  );
};

export default ChangeOfBasisStudio;
