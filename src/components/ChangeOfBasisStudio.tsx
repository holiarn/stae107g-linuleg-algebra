import React, { useState, useEffect, useMemo } from 'react';
import {
  Vec2,
  Mat2,
  det2,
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

type GridMode = 'E' | 'B' | 'C' | 'BC';
type WalkStep = 1 | 2 | 3 | null;
type SolverMethod = 'inverse' | 'gauss';

export interface ChangeOfBasisStudioProps {
  dark: boolean;
  presetId: string;
  onPresetChange: (presetId: string) => void;
}

export const ChangeOfBasisStudio: React.FC<ChangeOfBasisStudioProps> = ({
  dark,
  presetId,
  onPresetChange,
}) => {
  const pal = getGraphPalette(dark);

  const initialPreset = COB_PRESETS[0];
  const [b1, setB1] = useState<Vec2>([...initialPreset.b1]);
  const [b2, setB2] = useState<Vec2>([...initialPreset.b2]);
  const [c1, setC1] = useState<Vec2>([...initialPreset.c1]);
  const [c2, setC2] = useState<Vec2>([...initialPreset.c2]);
  const [xVec, setXVec] = useState<Vec2>([...initialPreset.defaultX]);

  const [gridMode, setGridMode] = useState<GridMode>('BC');
  const [walkStep, setWalkStep] = useState<WalkStep>(null);
  const [solverMethod, setSolverMethod] = useState<SolverMethod>('inverse');

  useEffect(() => {
    const found = COB_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    setB1([...found.b1]);
    setB2([...found.b2]);
    setC1([...found.c1]);
    setC2([...found.c2]);
    setXVec([...found.defaultX]);
    setWalkStep(null);
    setGridMode('BC');
  }, [presetId]);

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
            onPresetChange('custom');
            setB1(next);
          },
        },
        {
          id: 'cob_b2',
          position: b2,
          color: pal.secondary,
          snap: 0.5,
          onDrag: (next) => {
            onPresetChange('custom');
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
            onPresetChange('custom');
            setC1(next);
          },
        },
        {
          id: 'cob_c2',
          position: c2,
          color: pal.tertiary,
          snap: 0.5,
          onDrag: (next) => {
            onPresetChange('custom');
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
                        onPresetChange('custom');
                        setB1([v, b1[1]]);
                      }}
                    />
                    <NumericCell
                      value={b1[1]}
                      ariaLabel="b1 y"
                      onCommit={(v) => {
                        onPresetChange('custom');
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
                        onPresetChange('custom');
                        setB2([v, b2[1]]);
                      }}
                    />
                    <NumericCell
                      value={b2[1]}
                      ariaLabel="b2 y"
                      onCommit={(v) => {
                        onPresetChange('custom');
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
                        onPresetChange('custom');
                        setC1([v, c1[1]]);
                      }}
                    />
                    <NumericCell
                      value={c1[1]}
                      ariaLabel="c1 y"
                      onCommit={(v) => {
                        onPresetChange('custom');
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
                        onPresetChange('custom');
                        setC2([v, c2[1]]);
                      }}
                    />
                    <NumericCell
                      value={c2[1]}
                      ariaLabel="c2 y"
                      onCommit={(v) => {
                        onPresetChange('custom');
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
    </div>
  );
};

export default ChangeOfBasisStudio;
