import React, { useState, useMemo } from 'react';
import {
  Plane2D,
  Vector2DSpec,
  Line2DSpec,
  Polyline2DSpec,
  Polygon2DSpec,
  DraggableHandle2D,
} from './Plane2D';
import {
  Scene3D,
  Vector3DSpec,
  Plane3DSpec,
  Sphere3DSpec,
  Point3DSpec,
  RightAngle3DSpec,
} from './Scene3D';
import { ColorSlider } from './ColorSlider';
import { MathTex, MathText } from './MathTex';
import { getGraphPalette } from '../utils/graphTheme';
import { WorkshopVisualId } from '../data/workshops';
import {
  Vec2,
  Vec3,
  add3,
  scale3,
  dot2,
  norm2,
  mulMat2Vec2,
  fmtNum,
} from '../math/linalg';

export interface WorkshopVisualsProps {
  visualId: WorkshopVisualId;
  dark: boolean;
  completedSubparts: Record<string, boolean>;
}

// ------------------------------------------
// WS11 Problem 1: A^k * x along eigenbasis
// ------------------------------------------
const Ws11P1Visual: React.FC<{ dark: boolean }> = ({ dark }) => {
  const [powerK, setPowerK] = useState<number>(1);
  const pal = getGraphPalette(dark);

  const vecAkx = useMemo<Vec2>(() => {
    // A = [[2,1],[1,2]], x = [3,2] => 2.5*3^k*(1,1) + 0.5*1^k*(1,-1)
    const p3 = Math.pow(3, powerK);
    return [2.5 * p3 + 0.5, 2.5 * p3 - 0.5];
  }, [powerK]);

  const range = useMemo(() => {
    const m = Math.max(4, Math.abs(vecAkx[0]), Math.abs(vecAkx[1]));
    return Math.ceil(m * 1.18);
  }, [vecAkx]);

  const lines: Line2DSpec[] = [
    {
      dir: [1, 1],
      color: pal.secondary,
      dashed: true,
      width: 2,
      label: 'Span{(1, 1)}',
    },
    {
      dir: [1, -1],
      color: pal.tertiary,
      dashed: true,
      width: 1.8,
      label: 'Span{(1, -1)}',
    },
  ];

  const vectors: Vector2DSpec[] = [
    {
      to: [3, 2],
      color: pal.primary,
      label: 'x = (3, 2)',
      width: 2.6,
    },
    ...(powerK > 0
      ? [
          {
            to: vecAkx,
            color: pal.target,
            label: `A^${powerK}x`,
            width: 3.2,
            glow: true,
          } satisfies Vector2DSpec,
        ]
      : []),
  ];

  return (
    <div className="space-y-3">
      <Plane2D
        range={range}
        height={320}
        dark={dark}
        lines={lines}
        vectors={vectors}
      />
      <ColorSlider
        label={
          <span>
            Veldisvísir <MathTex tex="k" /> í <MathTex tex="A^k\mathbf{x}" />
          </span>
        }
        value={powerK}
        min={0}
        max={5}
        step={1}
        accentColor={pal.target}
        displayValue={`k = ${powerK}`}
        onChange={setPowerK}
      />
      <p className="text-[11px] text-slate-600 dark:text-slate-400">
        {powerK < 5
          ? 'Taktu eftir hvernig stærra eigingildið (λ₁ = 3) dregur A^k x hraðar og hraðar að línu (1, 1).'
          : 'Við k = 5 er hornið við (1, 1) næstum horfið — notaðu A⁵ = PD⁵P⁻¹ til að fá nákvæm hnit á blaði!'}
      </p>
    </div>
  );
};

// ------------------------------------------
// WS11 Problem 2: Markov Migration Trajectory
// ------------------------------------------
const Ws11P2Visual: React.FC<{ dark: boolean }> = ({ dark }) => {
  const [yearN, setYearN] = useState<number>(0);
  const pal = getGraphPalette(dark);

  const stateAtN = useMemo(() => {
    const r = Math.pow(0.7, yearN);
    const m = 80 / 3 - (50 / 3) * r;
    const u = 40 / 3 + (50 / 3) * r;
    return [m, u] as Vec2;
  }, [yearN]);

  const trajectoryPts = useMemo<Vec2[]>(() => {
    const pts: Vec2[] = [];
    for (let k = 0; k <= yearN; k++) {
      const r = Math.pow(0.7, k);
      pts.push([80 / 3 - (50 / 3) * r, 40 / 3 + (50 / 3) * r]);
    }
    return pts;
  }, [yearN]);

  const mPct = Math.round((stateAtN[0] / 40) * 100);
  const uPct = 100 - mPct;

  return (
    <div className="space-y-3">
      <Plane2D
        range={36}
        height={290}
        dark={dark}
        axisLabels={['Miðbær', 'Úthverfi']}
        lines={[
          {
            dir: [2, 1],
            color: pal.secondary,
            dashed: true,
            width: 2,
            label: 'Jafnvægislína (2,1)',
          },
        ]}
        segments={[
          {
            from: [0, 40],
            to: [40, 0],
            color: pal.dashed,
            dashed: true,
            width: 1.5,
          },
        ]}
        polylines={[
          {
            points: trajectoryPts,
            color: pal.target,
            width: 2.5,
          },
        ]}
        vectors={[
          {
            to: [10, 30],
            color: pal.primary,
            label: 'x₀ = (10, 30)',
            dashed: true,
            width: 2.2,
          },
          {
            to: stateAtN,
            color: pal.target,
            label: `x_${yearN}`,
            width: 3,
            glow: true,
          },
        ]}
      />

      <ColorSlider
        label={
          <span>
            Árafjöldi <MathTex tex="n" />
          </span>
        }
        value={yearN}
        min={0}
        max={20}
        step={1}
        accentColor={pal.target}
        displayValue={`n = ${yearN} ár`}
        onChange={setYearN}
      />

      {/* Compact population bar */}
      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 p-2.5 space-y-1.5 text-xs">
        <div className="flex justify-between font-mono">
          <span className="font-bold" style={{ color: pal.primary }}>
            Miðbær: {fmtNum(stateAtN[0], 1)} þús. ({mPct}%)
          </span>
          <span className="font-bold" style={{ color: pal.secondary }}>
            Úthverfi: {fmtNum(stateAtN[1], 1)} þús. ({uPct}%)
          </span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800 flex">
          <div
            className="h-full transition-all duration-150"
            style={{ width: `${mPct}%`, backgroundColor: pal.primary }}
          />
          <div
            className="h-full transition-all duration-150"
            style={{ width: `${uPct}%`, backgroundColor: pal.secondary }}
          />
        </div>
      </div>
    </div>
  );
};

// ------------------------------------------
// WS11 Problem 3: Reflection p(x) -> p(-x) in P3
// ------------------------------------------
const Ws11P3Visual: React.FC<{ dark: boolean }> = ({ dark }) => {
  const [kind, setKind] = useState<'even' | 'odd' | 'mixed'>('even');
  const pal = getGraphPalette(dark);

  const { origPts, reflPts, caption } = useMemo(() => {
    const fn =
      kind === 'even'
        ? (x: number) => 0.55 * x * x - 1.1
        : kind === 'odd'
        ? (x: number) => 0.35 * x * x * x - 0.9 * x
        : (x: number) => 0.28 * x * x * x + 0.45 * x * x - 0.6;

    const orig: Vec2[] = [];
    const refl: Vec2[] = [];
    const steps = 70;
    for (let i = 0; i <= steps; i++) {
      const x = -2.2 + (4.4 * i) / steps;
      orig.push([x, fn(x)]);
      refl.push([x, fn(-x)]);
    }

    const cap =
      kind === 'even'
        ? 'p(x) = 0.55x² − 1.1: Jafnstæð margliða helst óbreytt (Tp = +1·p)!'
        : kind === 'odd'
        ? 'p(x) = 0.35x³ − 0.9x: Oddstæð margliða speglast í −p(x) (Tp = −1·p)!'
        : 'Blandað (x³ + x²): Ferillinn p(−x) er hvorki +p(x) né −p(x), svo ekki eiginvigur.';

    return { origPts: orig, reflPts: refl, caption: cap };
  }, [kind]);

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-1.5">
        {(
          [
            ['even', 'Jafnstæð (λ=1)'],
            ['odd', 'Oddstæð (λ=-1)'],
            ['mixed', 'Blandað'],
          ] as const
        ).map(([id, lbl]) => (
          <button
            key={id}
            onClick={() => setKind(id)}
            className={`rounded-lg py-1.5 px-2 text-[11px] font-bold border transition ${
              kind === id
                ? 'bg-indigo-600 text-white border-indigo-500'
                : 'bg-slate-100 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
            }`}
          >
            {lbl}
          </button>
        ))}
      </div>

      <Plane2D
        range={2.5}
        height={300}
        dark={dark}
        polylines={[
          { points: origPts, color: pal.primary, width: 2.8 },
          { points: reflPts, color: pal.error, width: 2.4, dashed: true },
        ]}
      />

      <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-600 dark:text-slate-400">
        <span className="inline-flex items-center gap-1.5 font-semibold" style={{ color: pal.primary }}>
          <span className="h-0.5 w-4 inline-block rounded bg-current" /> p(x)
        </span>
        <span className="inline-flex items-center gap-1.5 font-semibold" style={{ color: pal.error }}>
          <span className="h-0.5 w-4 inline-block border-b-2 border-dashed border-current" /> (Tp)(x) = p(−x)
        </span>
      </div>

      <p className="text-xs text-slate-700 dark:text-slate-300">{caption}</p>
    </div>
  );
};

// ------------------------------------------
// WS11 Problem 4: Complex Argand Plane + Triangle Inequality
// ------------------------------------------
const Ws11P4Visual: React.FC<{ dark: boolean }> = ({ dark }) => {
  const [showTriangle, setShowTriangle] = useState(true);
  const pal = getGraphPalette(dark);

  const vectors: Vector2DSpec[] = [
    { to: [1, 2], color: pal.primary, label: 'z = 1+2i', width: 2.6 },
    { to: [1, -1], color: pal.secondary, label: 'u = 1−i', width: 2.6 },
    { to: [3, 1], color: pal.tertiary, label: 'v = 3+i', width: 2.6 },
    { to: [-2, -1], color: pal.error, label: 'w = −2−i', width: 2.8 },
    ...(showTriangle
      ? [
          {
            from: [-2, -1] as Vec2,
            to: [-1, -2] as Vec2,
            color: pal.secondary,
            dashed: true,
            label: '+u',
            width: 2.4,
          },
          {
            to: [-1, -2] as Vec2,
            color: pal.target,
            label: 'w+u',
            width: 3,
            glow: true,
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-2.5">
      <Plane2D
        range={4}
        height={320}
        dark={dark}
        axisLabels={['Re', 'Im']}
        vectors={vectors}
      />
      <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer select-none text-slate-700 dark:text-slate-300">
        <input
          type="checkbox"
          checked={showTriangle}
          onChange={(e) => setShowTriangle(e.target.checked)}
          className="rounded accent-indigo-500"
        />
        <span>
          Sýna þríhyrningsójöfnu <MathTex tex="|w + u| \le |w| + |u|" />
        </span>
      </label>
    </div>
  );
};

// ------------------------------------------
// WS11 Problem 5: Conjugate & 1/u on Complex Plane
// ------------------------------------------
const Ws11P5Visual: React.FC<{ dark: boolean }> = ({ dark }) => {
  const pal = getGraphPalette(dark);
  const invU: Vec2 = [2 / 13, -3 / 13];

  return (
    <div className="space-y-2.5">
      <Plane2D
        range={3.5}
        height={320}
        dark={dark}
        axisLabels={['Re', 'Im']}
        showUnitCircle
        vectors={[
          { to: [2, 3], color: pal.primary, label: 'u = 2+3i', width: 2.8 },
          {
            to: [2, -3],
            color: pal.tertiary,
            label: 'ū = 2−3i',
            dashed: true,
            width: 2.4,
          },
          {
            to: invU,
            color: pal.target,
            label: '1/u',
            width: 3.2,
            glow: true,
          },
        ]}
        points={[
          { pos: invU, color: pal.target, radius: 5.5 },
        ]}
      />
      <p className="text-xs text-slate-600 dark:text-slate-400">
        <MathText text={'Þegar við tökum andhverfu $1/u = \\bar{u}/|u|^2$ snýst hornið við (eins og $\\bar{u}$) og lengdin verður $1/|u|$ innan einingarhringsins.'} />
      </p>
    </div>
  );
};

// ------------------------------------------
// WS11 Problem 6 (Bonus): Fibonacci Golden Ratio
// ------------------------------------------
const Ws11P6Visual: React.FC<{ dark: boolean }> = ({ dark }) => {
  const pal = getGraphPalette(dark);
  const phi = (1 + Math.sqrt(5)) / 2;
  const fibPts: Vec2[] = [
    [1, 0],
    [1, 1],
    [2, 1],
    [3, 2],
    [5, 3],
    [8, 5],
  ];

  return (
    <Plane2D
      range={9}
      height={320}
      dark={dark}
      lines={[
        {
          dir: [phi, 1],
          color: pal.secondary,
          dashed: true,
          width: 2,
          label: 'Eiginlína (φ, 1)',
        },
      ]}
      polylines={[{ points: fibPts, color: pal.target, width: 2.2, dashed: true }]}
      points={fibPts.map((pos, idx) => ({
        pos,
        color: pal.primary,
        radius: 5,
        label: idx >= 2 ? `(${pos[0]},${pos[1]})` : undefined,
      }))}
    />
  );
};

// ------------------------------------------
// WS12 Problem 1: Complex Eigenvalues Spiral
// ------------------------------------------
const Ws12P1Visual: React.FC<{ dark: boolean }> = ({ dark }) => {
  const [stepK, setStepK] = useState<number>(2);
  const pal = getGraphPalette(dark);

  const { vectors, spiralPts, range } = useMemo(() => {
    const A: [[number, number], [number, number]] = [
      [1, 2],
      [-1, 3],
    ];
    let cur: Vec2 = [1, 0];
    const pts: Vec2[] = [cur];
    const vecs: Vector2DSpec[] = [
      { to: cur, color: pal.primary, label: 'x₀', width: 2.6 },
    ];

    for (let k = 1; k <= stepK; k++) {
      cur = mulMat2Vec2(A, cur);
      pts.push(cur);
      vecs.push({
        to: cur,
        color: k === stepK ? pal.target : pal.tertiary,
        label: `A^${k}x₀`,
        width: k === stepK ? 3.2 : 2.2,
        glow: k === stepK,
      });
    }

    const maxAbs = Math.max(
      3,
      ...pts.flatMap(([x, y]) => [Math.abs(x), Math.abs(y)])
    );
    return { vectors: vecs, spiralPts: pts, range: Math.ceil(maxAbs * 1.18) };
  }, [stepK, pal]);

  return (
    <div className="space-y-3">
      <Plane2D
        range={range}
        height={310}
        dark={dark}
        polylines={[{ points: spiralPts, color: pal.dashed, width: 1.8, dashed: true }]}
        vectors={vectors}
      />
      <ColorSlider
        label={
          <span>
            Fjöldi skrefa <MathTex tex="k" /> í <MathTex tex="A^k\mathbf{x}_0" />
          </span>
        }
        value={stepK}
        min={0}
        max={4}
        step={1}
        accentColor={pal.target}
        displayValue={`k = ${stepK}`}
        onChange={setStepK}
      />
    </div>
  );
};

// ------------------------------------------
// WS12 Problem 2: Block-Triangular vs Row Dependence in C
// ------------------------------------------
const Ws12P2Visual: React.FC<{ dark: boolean }> = ({ dark }) => {
  const [mode, setMode] = useState<'blocks' | 'matrixC'>('blocks');
  const pal = getGraphPalette(dark);

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-1.5">
        <button
          onClick={() => setMode('blocks')}
          className={`rounded-lg py-1.5 px-2 text-[11px] font-bold border transition ${
            mode === 'blocks'
              ? 'bg-indigo-600 text-white border-indigo-500'
              : 'bg-slate-100 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
          }`}
        >
          Blokk-þríhyrningsform (A, D)
        </button>
        <button
          onClick={() => setMode('matrixC')}
          className={`rounded-lg py-1.5 px-2 text-[11px] font-bold border transition ${
            mode === 'matrixC'
              ? 'bg-indigo-600 text-white border-indigo-500'
              : 'bg-slate-100 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
          }`}
        >
          Línuhæði í C (3D)
        </button>
      </div>

      {mode === 'blocks' ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 p-4 space-y-3">
          <p className="text-xs text-slate-700 dark:text-slate-300">
            <MathText text="Fylki með núll í neðri vinstri blokk skiptast í óháðar hornalínublokkir:" />
          </p>

          <div className="grid grid-cols-3 gap-1 max-w-[230px] mx-auto font-mono text-xs text-center">
            <div className="col-span-2 row-span-2 rounded-lg border-2 border-sky-500/60 bg-sky-500/15 p-2.5 grid grid-cols-2 gap-2 font-bold text-sky-700 dark:text-sky-300">
              <span>3</span>
              <span>1</span>
              <span>1</span>
              <span>3</span>
            </div>
            <div className="row-span-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white/70 dark:bg-slate-900/70 p-2.5 flex flex-col justify-between text-slate-500">
              <span>−1</span>
              <span>−1</span>
            </div>
            <div className="col-span-2 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 p-2 flex justify-around text-slate-400">
              <span>0</span>
              <span>0</span>
            </div>
            <div className="rounded-lg border-2 border-emerald-500/60 bg-emerald-500/15 p-2 font-bold text-emerald-700 dark:text-emerald-300">
              2
            </div>
          </div>

          <p className="text-[11px] text-slate-600 dark:text-slate-400 text-center">
            <MathText text={'$\\det(A - \\lambda I) = \\det(\\text{blá blokk} - \\lambda I_2) \\cdot \\det(\\text{græn blokk} - \\lambda I_1)$'} />
          </p>
        </div>
      ) : (
        <Scene3D
          dark={dark}
          height={300}
          axisLength={6}
          cameraPosition={[8, 6, 8]}
          planes={[
            {
              u: [1, 2, 3],
              v: [1, 1, 1],
              size: 4.5,
              color: pal.primary,
              opacity: 0.22,
              texLabel: '\\text{Row } C',
            },
          ]}
          vectors={[
            { to: [1, 2, 3], color: pal.primary, texLabel: '\\mathbf{r}_1' },
            { to: [2, 4, 6], color: pal.error, texLabel: '\\mathbf{r}_2 = 2\\mathbf{r}_1' },
            { to: [1, 1, 1], color: pal.secondary, texLabel: '\\mathbf{r}_3' },
          ]}
        />
      )}
    </div>
  );
};

// ------------------------------------------
// WS12 Problem 3: Dot product angle classifier
// ------------------------------------------
const Ws12P3Visual: React.FC<{ dark: boolean }> = ({ dark }) => {
  const [pair, setPair] = useState<'uv' | 'uw' | 'vw'>('vw');
  const pal = getGraphPalette(dark);

  const u: Vec2 = [2, 1];
  const v: Vec2 = [1, 2];
  const w: Vec2 = [-1, 0.5];

  const [aVec, bVec] =
    pair === 'uv' ? [u, v] : pair === 'uw' ? [u, w] : [v, w];
  const dotVal = dot2(aVec, bVec);

  const arcData = useMemo(() => {
    const angA = Math.atan2(aVec[1], aVec[0]);
    const angB = Math.atan2(bVec[1], bVec[0]);
    let diff = angB - angA;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;

    const r = 0.65;
    const pts: Vec2[] = [];
    for (let i = 0; i <= 24; i++) {
      const a = angA + (diff * i) / 24;
      pts.push([r * Math.cos(a), r * Math.sin(a)]);
    }

    const color =
      Math.abs(dotVal) < 1e-6
        ? pal.primary
        : dotVal > 0
        ? pal.secondary
        : pal.target;

    return { pts, color };
  }, [aVec, bVec, dotVal, pal]);

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-1.5">
        {(
          [
            ['uv', 'u og v'],
            ['uw', 'u og w'],
            ['vw', 'v og w'],
          ] as const
        ).map(([id, lbl]) => (
          <button
            key={id}
            onClick={() => setPair(id)}
            className={`rounded-lg py-1.5 text-xs font-bold border transition ${
              pair === id
                ? 'bg-indigo-600 text-white border-indigo-500'
                : 'bg-slate-100 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
            }`}
          >
            {lbl}
          </button>
        ))}
      </div>

      <Plane2D
        range={2.8}
        height={300}
        dark={dark}
        polylines={[{ points: arcData.pts, color: arcData.color, width: 3 }]}
        vectors={[
          { to: u, color: pal.primary, label: 'u=(2,1)', width: 2.6 },
          { to: v, color: pal.secondary, label: 'v=(1,2)', width: 2.6 },
          { to: w, color: pal.tertiary, label: 'w=(-1, 0.5)', width: 2.6 },
        ]}
      />
    </div>
  );
};

// ------------------------------------------
// WS12 Problem 4: Right Triangle ABC
// ------------------------------------------
const Ws12P4Visual: React.FC<{
  dark: boolean;
  rightAngleChecked: boolean;
}> = ({ dark, rightAngleChecked }) => {
  const pal = getGraphPalette(dark);
  const A: Vec2 = [5, 2];
  const B: Vec2 = [3, 1];
  const C: Vec2 = [1, 5];

  // Right angle corner square at B along BA and BC
  const uBA: Vec2 = [2 / Math.sqrt(5), 1 / Math.sqrt(5)];
  const uBC: Vec2 = [-2 / Math.sqrt(20), 4 / Math.sqrt(20)];
  const s = 0.45;
  const p1: Vec2 = [B[0] + uBA[0] * s, B[1] + uBA[1] * s];
  const p2: Vec2 = [p1[0] + uBC[0] * s, p1[1] + uBC[1] * s];
  const p3: Vec2 = [B[0] + uBC[0] * s, B[1] + uBC[1] * s];

  const polygons: Polygon2DSpec[] = [
    {
      vertices: [A, B, C],
      fillColor: dark ? 'rgba(56, 189, 248, 0.14)' : 'rgba(2, 132, 199, 0.22)',
      strokeColor: pal.primary,
      strokeWidth: 2.4,
    },
  ];

  const polylines: Polyline2DSpec[] = rightAngleChecked
    ? [{ points: [p1, p2, p3], color: pal.target, width: 2.6 }]
    : [];

  return (
    <Plane2D
      range={6}
      height={320}
      dark={dark}
      polygons={polygons}
      polylines={polylines}
      points={[
        { pos: A, color: pal.primary, label: 'A(5,2)', radius: 6 },
        { pos: B, color: rightAngleChecked ? pal.target : pal.secondary, label: 'B(3,1)', radius: 6 },
        { pos: C, color: pal.tertiary, label: 'C(1,5)', radius: 6 },
      ]}
    />
  );
};

// ------------------------------------------
// WS12 Problem 5: Subspace Traps in R^3 (Plane vs Spheres)
// ------------------------------------------
const Ws12P5Visual: React.FC<{ dark: boolean }> = ({ dark }) => {
  const [subset, setSubset] = useState<'H1' | 'H2' | 'H3'>('H3');
  const pal = getGraphPalette(dark);

  const planes: Plane3DSpec[] =
    subset === 'H1'
      ? [
          {
            u: [1, -1, 0],
            v: [0, 1, -1],
            size: 3,
            color: pal.secondary,
            opacity: 0.22,
            texLabel: 'H_1: x+y+z=0',
          },
        ]
      : [];

  const spheres: Sphere3DSpec[] =
    subset === 'H2'
      ? [
          {
            center: [0, 0, 0],
            radius: 1,
            color: pal.error,
            opacity: 0.2,
            texLabel: 'H_2: \\|\\mathbf{v}\\|=1',
          },
        ]
      : subset === 'H3'
      ? [
          {
            center: [1, 0, 0],
            radius: 1,
            color: pal.target,
            opacity: 0.2,
            texLabel: 'H_3: \\text{kúla um }(1,0,0)',
          },
        ]
      : [];

  const points: Point3DSpec[] =
    subset === 'H2'
      ? [
          {
            pos: [0, 0, 0],
            color: pal.error,
            radius: 0.12,
            texLabel: '\\mathbf{0} \\notin H_2',
          },
        ]
      : subset === 'H3'
      ? [
          {
            pos: [0, 0, 0],
            color: pal.secondary,
            radius: 0.11,
            texLabel: '\\mathbf{0} \\in H_3',
          },
          {
            pos: [2, 0, 0],
            color: pal.primary,
            radius: 0.11,
            texLabel: '\\mathbf{u}=(2,0,0) \\in H_3',
          },
          {
            pos: [3.6, 0, 0],
            color: pal.error,
            radius: 0.12,
            texLabel: '2\\mathbf{u}=(4,0,0) \\notin H_3',
          },
        ]
      : [
          {
            pos: [0, 0, 0],
            color: pal.secondary,
            radius: 0.1,
            texLabel: '\\mathbf{0} \\in H_1',
          },
        ];

  const vectors: Vector3DSpec[] =
    subset === 'H1'
      ? [{ to: [1, 1, 1], color: pal.tertiary, texLabel: '(1,1,1) \\perp H_1' }]
      : [];

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-1.5">
        {(
          [
            ['H1', 'H₁ (Slétta)'],
            ['H2', 'H₂ (‖v‖=1)'],
            ['H3', 'H₃ (Gildra!)'],
          ] as const
        ).map(([id, lbl]) => (
          <button
            key={id}
            onClick={() => setSubset(id)}
            className={`rounded-lg py-1.5 text-xs font-bold border transition ${
              subset === id
                ? 'bg-indigo-600 text-white border-indigo-500'
                : 'bg-slate-100 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
            }`}
          >
            {lbl}
          </button>
        ))}
      </div>

      <Scene3D
        dark={dark}
        height={300}
        axisLength={3.5}
        cameraPosition={[4.2, 3.2, 4.4]}
        planes={planes}
        spheres={spheres}
        points={points}
        vectors={vectors}
      />
    </div>
  );
};

// ------------------------------------------
// WS12 Problem 6: Draggable C for Skyscraper Triangle
// ------------------------------------------
const Ws12P6Visual: React.FC<{ dark: boolean }> = ({ dark }) => {
  const [cPos, setCPos] = useState<Vec2>([3, 3.5]);
  const pal = getGraphPalette(dark);

  const A: Vec2 = [1, 1];
  const B: Vec2 = [5, 1];

  const ab: Vec2 = [B[0] - A[0], B[1] - A[1]];
  const ac: Vec2 = [cPos[0] - A[0], cPos[1] - A[1]];
  const bc: Vec2 = [cPos[0] - B[0], cPos[1] - B[1]];

  const lenAB = norm2(ab);
  const lenAC = norm2(ac);
  const lenBC = norm2(bc);
  const dotABAC = dot2(ab, ac);

  const isEquilateral =
    Math.abs(lenAC - lenAB) < 0.15 && Math.abs(lenBC - lenAB) < 0.15;
  const isRightAtA = Math.abs(dotABAC) < 0.15 && lenAC > 0.2;

  const handles: DraggableHandle2D[] = [
    {
      id: 'pt_C',
      position: cPos,
      color: isEquilateral || isRightAtA ? pal.secondary : pal.target,
      label: 'C',
      snap: 0.25,
      onDrag: setCPos,
    },
  ];

  return (
    <div className="space-y-2.5">
      <Plane2D
        range={6}
        height={300}
        dark={dark}
        polygons={[
          {
            vertices: [A, B, cPos],
            fillColor: isEquilateral
              ? 'rgba(16, 185, 129, 0.22)'
              : 'rgba(56, 189, 248, 0.14)',
            strokeColor: isEquilateral ? pal.secondary : pal.primary,
            strokeWidth: 2.2,
          },
        ]}
        segments={[
          { from: A, to: B, color: pal.primary, width: 3 },
        ]}
        points={[
          { pos: A, color: pal.primary, label: 'A(1,1)', radius: 5.5 },
          { pos: B, color: pal.primary, label: 'B(5,1)', radius: 5.5 },
        ]}
        draggableHandles={handles}
        helperHint="Dragðu hornpunktinn C með músinni · Shift fyrir fínstillingu"
      />

      <div className="grid grid-cols-3 gap-1.5 text-[11px] font-mono">
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 px-2.5 py-1.5">
          <span className="text-slate-500 block">|AC| (|AB|=4)</span>
          <strong className="text-slate-900 dark:text-white">{fmtNum(lenAC, 2)}</strong>
        </div>
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 px-2.5 py-1.5">
          <span className="text-slate-500 block">|BC|</span>
          <strong className="text-slate-900 dark:text-white">{fmtNum(lenBC, 2)}</strong>
        </div>
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 px-2.5 py-1.5">
          <span className="text-slate-500 block">AB · AC</span>
          <strong
            style={{
              color: isRightAtA ? pal.secondary : pal.target,
            }}
          >
            {fmtNum(dotABAC, 2)}
          </strong>
        </div>
      </div>
    </div>
  );
};

// ------------------------------------------
// WS12 Problem 7: Row A perp Nul A in 3D
// ------------------------------------------
const Ws12P7Visual: React.FC<{ dark: boolean }> = ({ dark }) => {
  const [tCoef, setTCoef] = useState<number>(1);
  const pal = getGraphPalette(dark);

  const r1: Vec3 = [1, 1, 0];
  const r2: Vec3 = [0, 1, 1];
  const xNul: Vec3 = [1, -1, 1];
  const wRow = add3(scale3(r1, tCoef), scale3(r2, 1 - 0.5 * tCoef));

  const rightAngles: RightAngle3DSpec[] = [
    {
      vertex: [0, 0, 0],
      dirA: wRow,
      dirB: xNul,
      size: 0.32,
      color: pal.target,
    },
  ];

  return (
    <div className="space-y-3">
      <Scene3D
        dark={dark}
        height={300}
        axisLength={3}
        cameraPosition={[4.6, 3.4, 4.6]}
        planes={[
          {
            u: r1,
            v: r2,
            size: 2.5,
            color: pal.primary,
            opacity: 0.22,
            texLabel: '\\text{Row } A',
          },
        ]}
        lines={[
          {
            dir: xNul,
            span: 2.6,
            color: pal.error,
            dashed: true,
            texLabel: '\\text{Nul } A',
          },
        ]}
        vectors={[
          { to: wRow, color: pal.secondary, texLabel: '\\mathbf{w} \\in \\text{Row } A' },
          { to: xNul, color: pal.error, texLabel: '\\mathbf{x} \\in \\text{Nul } A' },
        ]}
        rightAngles={rightAngles}
      />

      <ColorSlider
        label={
          <span>
            Færa <MathTex tex="\mathbf{w}" /> innan <MathTex tex="\text{Row } A" />
          </span>
        }
        value={tCoef}
        min={-1.5}
        max={1.5}
        step={0.25}
        accentColor={pal.secondary}
        displayValue="w · x = 0"
        onChange={setTCoef}
      />
    </div>
  );
};

export const WorkshopVisuals: React.FC<WorkshopVisualsProps> = ({
  visualId,
  dark,
  completedSubparts,
}) => {
  switch (visualId) {
    case 'ws11_p1':
      return <Ws11P1Visual dark={dark} />;
    case 'ws11_p2':
      return <Ws11P2Visual dark={dark} />;
    case 'ws11_p3':
      return <Ws11P3Visual dark={dark} />;
    case 'ws11_p4':
      return <Ws11P4Visual dark={dark} />;
    case 'ws11_p5':
      return <Ws11P5Visual dark={dark} />;
    case 'ws11_p6':
      return <Ws11P6Visual dark={dark} />;
    case 'ws12_p1':
      return <Ws12P1Visual dark={dark} />;
    case 'ws12_p2':
      return <Ws12P2Visual dark={dark} />;
    case 'ws12_p3':
      return <Ws12P3Visual dark={dark} />;
    case 'ws12_p4':
      return (
        <Ws12P4Visual
          dark={dark}
          rightAngleChecked={Boolean(completedSubparts['ws12_p4_a'])}
        />
      );
    case 'ws12_p5':
      return <Ws12P5Visual dark={dark} />;
    case 'ws12_p6':
      return <Ws12P6Visual dark={dark} />;
    case 'ws12_p7':
      return <Ws12P7Visual dark={dark} />;
    default:
      return null;
  }
};

export default WorkshopVisuals;
