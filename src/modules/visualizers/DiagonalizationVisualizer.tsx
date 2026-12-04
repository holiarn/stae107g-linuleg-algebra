import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Play, Lightbulb } from 'lucide-react';
import { Mat2, Vec2, mulMat2, mulMat2Vec2, inv2, fmtNum } from '../../math/linalg';
import {
  Plane2D,
  Polygon2DSpec,
  Vector2DSpec,
  BasisGrid2DSpec,
} from '../../components/Plane2D';
import { MathTex } from '../../components/MathTex';
import { ColorSlider } from '../../components/ColorSlider';
import { LiveCalcCard, texMat, texCol, texNumP } from '../../components/LiveCalcCard';
import { UNIT_SQUARE_VERTICES } from '../../data/shapes2D';
import { useAnimatedMat2 } from '../../hooks/useAnimatedMat2';
import { adaptGraphColor } from '../../utils/graphTheme';

const COL_V1 = '#34d399'; // eigenvector v1 (λ1)
const COL_V2 = '#38bdf8'; // eigenvector v2 (λ2)
const COL_X = '#fbbf24'; // the vector x being transformed

const IDENTITY: Mat2 = [
  [1, 0],
  [0, 1],
];

interface DiagPreset {
  id: string;
  label: string;
  A: Mat2;
  /** Columns are the eigenvectors v1, v2 */
  P: Mat2;
  lambdas: [number, number];
}

const PRESETS: DiagPreset[] = [
  {
    id: 'sym',
    label: 'Samhverft (λ = 2, 1)',
    A: [
      [1.5, 0.5],
      [0.5, 1.5],
    ],
    P: [
      [1, 1],
      [1, -1],
    ],
    lambdas: [2, 1],
  },
  {
    id: 'nonsym',
    label: 'Ósamhverft (λ = 2, 1)',
    A: [
      [1, 1],
      [0, 2],
    ],
    P: [
      [1, 1],
      [1, 0],
    ],
    lambdas: [2, 1],
  },
  {
    id: 'neg',
    label: 'Neikvætt eigingildi (λ = 2, −1)',
    A: [
      [0.5, 1.5],
      [1.5, 0.5],
    ],
    P: [
      [1, 1],
      [1, -1],
    ],
    lambdas: [2, -1],
  },
];

type Stage = 0 | 1 | 2 | 3;

const STAGE_LABELS: Record<Stage, string> = {
  0: 'Upphaf',
  1: 'Skref 1: P⁻¹ (skipta yfir í eigingrunn)',
  2: 'Skref 2: Dᵏ (teygja eftir ásum)',
  3: 'Skref 3: P (til baka í venjuleg hnit)',
};

const STAGE_EXPLAIN: Record<Stage, string> = {
  0: 'Skekkta netið er eigingrunnurinn: línurnar liggja eftir eiginvigrunum v₁ og v₂. Í venjulegum hnitum er erfitt að sjá hvað Aᵏ gerir.',
  1: 'P⁻¹ réttir eigingrunninn: v₁ ↦ e₁ og v₂ ↦ e₂. Netið verður hornrétt og x verður að B-hnitunum [x]_B.',
  2: 'Í eigingrunninum er Aᵏ bara hornalínufylkið Dᵏ: hreinn skali um λ₁ᵏ eftir fyrri ásnum og λ₂ᵏ eftir þeim seinni. Enginn snúningur, engin skekking!',
  3: 'P færir allt aftur í venjuleg hnit. Guli vigurinn lendir nákvæmlega á Aᵏx (punktalínan) — sama niðurstaða og k-föld fylkjamargföldun.',
};

function diagPow(l: [number, number], k: number): Mat2 {
  return [
    [Math.pow(l[0], k), 0],
    [0, Math.pow(l[1], k)],
  ];
}

export const DiagonalizationVisualizer: React.FC<{ dark: boolean }> = ({ dark }) => {
  const [presetId, setPresetId] = useState('sym');
  const [k, setK] = useState(2);
  const [stage, setStage] = useState<Stage>(0);
  const [x, setX] = useState<Vec2>([1, 0.5]);
  const playTimers = useRef<number[]>([]);

  const preset = PRESETS.find((p) => p.id === presetId)!;
  const { A, P, lambdas } = preset;
  const Pinv = useMemo(() => inv2(P) ?? IDENTITY, [P]);
  const Dk = useMemo(() => diagPow(lambdas, k), [lambdas, k]);
  const Ak = useMemo(() => mulMat2(mulMat2(P, Dk), Pinv), [P, Dk, Pinv]);

  // Sanity: A^k by repeated multiplication (shown as a check)
  const AkDirect = useMemo(() => {
    let M = IDENTITY;
    for (let i = 0; i < k; i++) M = mulMat2(A, M);
    return M;
  }, [A, k]);

  const stageTargets: Record<Stage, Mat2> = useMemo(
    () => ({
      0: IDENTITY,
      1: Pinv,
      2: mulMat2(Dk, Pinv),
      3: Ak,
    }),
    [Pinv, Dk, Ak]
  );

  const M = useAnimatedMat2(stageTargets[stage], 650);

  useEffect(
    () => () => {
      playTimers.current.forEach((t) => window.clearTimeout(t));
    },
    []
  );

  const playAll = () => {
    playTimers.current.forEach((t) => window.clearTimeout(t));
    setStage(0);
    playTimers.current = [1, 2, 3].map((s, i) =>
      window.setTimeout(() => setStage(s as Stage), 900 * (i + 1))
    );
  };

  const v1: Vec2 = [P[0][0], P[1][0]];
  const v2: Vec2 = [P[0][1], P[1][1]];
  const xB = mulMat2Vec2(Pinv, x);
  const DkxB = mulMat2Vec2(Dk, xB);
  const Akx = mulMat2Vec2(Ak, x);

  // View range follows the displayed content (eigen-parallelogram, x and target)
  const range = useMemo(() => {
    const pts: Vec2[] = [
      ...UNIT_SQUARE_VERTICES.map((c) => mulMat2Vec2(M, mulMat2Vec2(P, c))),
      mulMat2Vec2(M, x),
      ...(stage >= 2 ? [Akx] : []),
    ];
    const mx = Math.max(1, ...pts.flatMap((p) => [Math.abs(p[0]), Math.abs(p[1])]));
    return Math.max(3, Math.ceil(mx * 1.15 + 0.3));
  }, [M, P, x, Akx, stage]);

  const MP = mulMat2(M, P);
  const grids = useMemo<BasisGrid2DSpec[]>(
    () => [
      {
        b1: [MP[0][0], MP[1][0]],
        b2: [MP[0][1], MP[1][1]],
        color: dark ? 'rgba(52, 211, 153, 0.22)' : 'rgba(5, 150, 105, 0.2)',
        lineWidth: 1.2,
        count: 10,
      },
    ],
    [MP, dark]
  );

  const polygons = useMemo<Polygon2DSpec[]>(
    () => [
      {
        vertices: UNIT_SQUARE_VERTICES.map((c) => mulMat2Vec2(MP, c)),
        fillColor: 'rgba(56, 189, 248, 0.16)',
        strokeColor: '#38bdf8',
        strokeWidth: 1.8,
      },
    ],
    [MP]
  );

  const labelsByStage: Record<Stage, [string, string, string]> = {
    0: ['v₁', 'v₂', 'x'],
    1: ['e₁', 'e₂', '[x]_B'],
    2: ['λ₁ᵏe₁', 'λ₂ᵏe₂', 'Dᵏ[x]_B'],
    3: ['λ₁ᵏv₁', 'λ₂ᵏv₂', 'Aᵏx'],
  };
  const [l1, l2, lx] = labelsByStage[stage];

  const vectors = useMemo<Vector2DSpec[]>(() => {
    const out: Vector2DSpec[] = [];
    // Ghost target A^k x so students see where step 3 must land
    out.push({ to: Akx, color: COL_X, dashed: true, width: 2 });
    out.push({ to: [MP[0][0], MP[1][0]], color: COL_V1, label: l1, width: 2.8 });
    out.push({ to: [MP[0][1], MP[1][1]], color: COL_V2, label: l2, width: 2.8 });
    out.push({ to: mulMat2Vec2(M, x), color: COL_X, label: lx, width: 3.2, glow: true });
    return out;
  }, [Akx, MP, M, x, l1, l2, lx]);

  // Solid highlight colours (amber-100 / amber-950) keep KaTeX colour parsing simple
  const highlight = dark ? '#451a03' : '#fef3c7';
  const hl = (tex: string, on: boolean) => (on ? `\\colorbox{${highlight}}{$${tex}$}` : tex);

  const powTex = (l: number) => `${texNumP(l)}^{${k}}`;
  const DkTex = `D^{${k}} = \\begin{bmatrix} ${powTex(lambdas[0])} & 0 \\\\ 0 & ${powTex(lambdas[1])} \\end{bmatrix} = ${texMat(Dk)}`;

  const directMatches =
    Math.abs(AkDirect[0][0] - Ak[0][0]) +
      Math.abs(AkDirect[0][1] - Ak[0][1]) +
      Math.abs(AkDirect[1][0] - Ak[1][0]) +
      Math.abs(AkDirect[1][1] - Ak[1][1]) <
    1e-6;

  return (
    <div className="space-y-3">
      {/* Presets + power */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 mr-1">
            Fylki:
          </span>
          {PRESETS.map((p) => (
            <button
              key={p.id}
              onClick={() => {
                setPresetId(p.id);
                setStage(0);
              }}
              className={`rounded-full px-3 py-1 text-xs font-bold border transition ${
                presetId === p.id
                  ? 'bg-indigo-600 text-white border-indigo-500 shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-indigo-400'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
            Veldi <MathTex tex="k" />:
          </span>
          <div className="inline-flex rounded-lg bg-slate-100 dark:bg-slate-800/80 p-0.5 border border-slate-200 dark:border-slate-700">
            {[1, 2, 3, 4].map((kk) => (
              <button
                key={kk}
                onClick={() => setK(kk)}
                className={`rounded-md px-2.5 py-1 text-[11px] font-bold font-mono transition ${
                  k === kk
                    ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-2xs'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {kk}
              </button>
            ))}
          </div>
          <button
            onClick={playAll}
            className="inline-flex items-center gap-1 rounded-lg border border-indigo-500/40 bg-indigo-500/10 px-2.5 py-1 text-[11px] font-bold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-500/20 transition"
          >
            <Play className="h-3.5 w-3.5" />
            Spila öll skref
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* LEFT: stepper + graph + explanation */}
        <div className="lg:col-span-8 space-y-2.5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {([0, 1, 2, 3] as const).map((s) => (
              <button
                key={s}
                onClick={() => setStage(s)}
                className={`rounded-lg border px-2.5 py-1.5 text-left text-[11px] sm:text-xs font-bold leading-tight transition ${
                  stage === s
                    ? 'border-indigo-500 bg-indigo-600 text-white shadow-xs'
                    : stage > s
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:border-indigo-400'
                }`}
              >
                {STAGE_LABELS[s]}
              </button>
            ))}
          </div>

          <Plane2D
            dark={dark}
            range={range}
            faintStandardGrid
            customGrids={grids}
            polygons={polygons}
            vectors={vectors}
            className="h-[400px] xl:h-[460px]"
          />

          <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/[0.06] px-3.5 py-2.5 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
            <span className="font-bold text-indigo-700 dark:text-indigo-300">{STAGE_LABELS[stage]}: </span>
            {STAGE_EXPLAIN[stage]}
          </div>
        </div>

        {/* RIGHT: live chain, factor matrices, x controls */}
        <div className="math-compact lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-3.5 space-y-3 max-h-[620px] overflow-y-auto">
          <LiveCalcCard
            caption="Fylgdu vigrinum x í gegnum skrefin þrjú (lesið frá hægri til vinstri):"
            lines={[
              `A^{${k}}\\mathbf{x} = ${hl('P', stage === 3)}\\,${hl(`D^{${k}}`, stage === 2)}\\,${hl('P^{-1}', stage === 1)}\\,\\mathbf{x}`,
              `\\mathbf{x} = ${texCol(x)}`,
              hl(`[\\mathbf{x}]_{\\mathcal{B}} = P^{-1}\\mathbf{x} = ${texCol(xB)}`, stage === 1),
              hl(
                `D^{${k}}[\\mathbf{x}]_{\\mathcal{B}} = \\begin{bmatrix} ${powTex(lambdas[0])}\\cdot${texNumP(xB[0])} \\\\ ${powTex(lambdas[1])}\\cdot${texNumP(xB[1])} \\end{bmatrix} = ${texCol(DkxB)}`,
                stage === 2
              ),
              hl(`A^{${k}}\\mathbf{x} = P\\,D^{${k}}[\\mathbf{x}]_{\\mathcal{B}} = ${texCol(Akx)}`, stage === 3),
            ]}
            footer={
              <span className={directMatches ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300'}>
                {directMatches ? '✓ ' : '✗ '}Sannreynt: <MathTex tex={`A\\cdot A\\cdots A\\ (${k}\\times)`} /> gefur sama fylki{' '}
                <MathTex tex={`A^{${k}}`} />.
              </span>
            }
          />

          <div className="rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-2.5 py-1.5 text-[12px] text-slate-800 dark:text-slate-100">
            <span className="block text-[11px] font-bold text-slate-500 dark:text-slate-400">
              Þættirnir í <MathTex tex="A = PDP^{-1}" />
            </span>
            <MathTex tex={`A = ${texMat(A)},\\quad P = ${texMat(P)},\\quad P^{-1} = ${texMat(Pinv)}`} block />
            <MathTex tex={DkTex} block />
            <MathTex tex={`A^{${k}} = PD^{${k}}P^{-1} = ${texMat(Ak)}`} block />
          </div>

          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <span className="block text-xs font-bold text-slate-700 dark:text-slate-200">
              Veldu vigurinn <MathTex tex="\mathbf{x}" />:
            </span>
            <ColorSlider
              label={<MathTex tex="x_1" />}
              value={x[0]}
              min={-2}
              max={2}
              step={0.5}
              accentColor={COL_X}
              onChange={(v) => setX([v, x[1]])}
            />
            <ColorSlider
              label={<MathTex tex="x_2" />}
              value={x[1]}
              min={-2}
              max={2}
              step={0.5}
              accentColor={COL_X}
              onChange={(v) => setX([x[0], v])}
            />
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              <span style={{ color: adaptGraphColor(COL_V1, dark) }} className="font-bold">
                <MathTex tex="\mathbf{v}_1" />
              </span>{' '}
              = ({fmtNum(v1[0])}, {fmtNum(v1[1])}) með <MathTex tex={`\\lambda_1 = ${fmtNum(lambdas[0])}`} />
              {' · '}
              <span style={{ color: adaptGraphColor(COL_V2, dark) }} className="font-bold">
                <MathTex tex="\mathbf{v}_2" />
              </span>{' '}
              = ({fmtNum(v2[0])}, {fmtNum(v2[1])}) með <MathTex tex={`\\lambda_2 = ${fmtNum(lambdas[1])}`} />
            </p>
          </div>

          <div className="rounded-lg border border-amber-500/30 bg-amber-500/[0.07] px-3 py-2 text-[11.5px] leading-relaxed text-slate-700 dark:text-slate-200">
            <div className="flex items-center gap-1.5 font-bold text-amber-700 dark:text-amber-300">
              <Lightbulb className="h-3.5 w-3.5" />
              Af hverju er þetta svona fljótlegt?
            </div>
            Að reikna <MathTex tex="A^k" /> beint krefst <MathTex tex="k-1" /> fylkjamargfaldana (hér{' '}
            {k - 1}). Með hornalínugeringu þarf aðeins að hefja tvö eigingildi í{' '}
            <MathTex tex="k" />
            -ta veldi: <MathTex tex={`${powTex(lambdas[0])} = ${fmtNum(Math.pow(lambdas[0], k))}`} /> og{' '}
            <MathTex tex={`${powTex(lambdas[1])} = ${fmtNum(Math.pow(lambdas[1], k))}`} />. Það virkar jafn
            auðveldlega fyrir <MathTex tex="k = 100" />!
          </div>
        </div>
      </div>
    </div>
  );
};

export default DiagonalizationVisualizer;
