import React, { useMemo, useState } from 'react';
import { CheckCircle2, XCircle, Infinity as InfinityIcon } from 'lucide-react';
import {
  Vec2,
  Vec3,
  cross3,
  normalize3,
  scale3,
  dot3,
  rref,
  fmtNum,
} from '../../math/linalg';
import { Plane2D, Line2DSpec, Point2DSpec } from '../../components/Plane2D';
import { Scene3D, Plane3DSpec, Line3DSpec, Point3DSpec } from '../../components/Scene3D';
import { MathTex } from '../../components/MathTex';
import { ColorSlider } from '../../components/ColorSlider';
import { texMat } from '../../components/LiveCalcCard';
import { adaptGraphColor } from '../../utils/graphTheme';

type Dim = 2 | 3;
type SystemCase = 'unique' | 'none' | 'infinite';

/** Row colours: equation 1, 2, 3 (lines in ℝ² / planes in ℝ³). */
const ROW_COLORS = ['#38bdf8', '#34d399', '#a78bfa'];
const COL_SOLUTION = '#fbbf24';

interface SystemPreset {
  id: SystemCase;
  label: string;
  /** Augmented matrix [A | b] */
  aug2: number[][];
  aug3: number[][];
}

const PRESETS: SystemPreset[] = [
  {
    id: 'unique',
    label: '1 lausn (skerast í punkti)',
    aug2: [
      [1, 1, 3],
      [1, -1, 1],
    ],
    aug3: [
      [1, 1, 1, 3],
      [1, -1, 0, 0],
      [0, 1, -1, 0],
    ],
  },
  {
    id: 'none',
    label: 'Engin lausn (ósamkvæmt)',
    aug2: [
      [1, 1, 3],
      [1, 1, 1],
    ],
    aug3: [
      [1, 1, 1, 3],
      [1, 1, 1, -1],
      [1, -1, 0, 0],
    ],
  },
  {
    id: 'infinite',
    label: 'Óendanlega margar (frjáls breyta)',
    aug2: [
      [1, 1, 2],
      [2, 2, 4],
    ],
    aug3: [
      [1, 1, 1, 3],
      [1, -1, 0, 0],
      [2, 0, 1, 3],
    ],
  },
];

interface SystemAnalysis {
  kind: SystemCase;
  R: number[][];
  pivotCols: number[];
  /** Row index (in RREF) of a [0 … 0 | c≠0] row, if any */
  badRow: number;
  freeCols: number[];
  /** Particular solution (free vars = 0) */
  particular: number[];
  /** Direction vectors, one per free variable */
  directions: number[][];
}

function analyze(aug: number[][]): SystemAnalysis {
  const n = aug[0].length - 1;
  const { rref: R, pivotCols } = rref(aug);
  const badRow = R.findIndex(
    (row) => row.slice(0, n).every((x) => Math.abs(x) < 1e-9) && Math.abs(row[n]) > 1e-9
  );
  const varPivots = pivotCols.filter((c) => c < n);
  const freeCols = Array.from({ length: n }, (_, i) => i).filter((c) => !varPivots.includes(c));

  const particular = new Array(n).fill(0);
  varPivots.forEach((col, r) => {
    particular[col] = R[r][n];
  });
  const directions = freeCols.map((f) => {
    const d = new Array(n).fill(0);
    d[f] = 1;
    varPivots.forEach((col, r) => {
      d[col] = -R[r][f];
    });
    return d;
  });

  const kind: SystemCase = badRow >= 0 ? 'none' : freeCols.length === 0 ? 'unique' : 'infinite';
  return { kind, R, pivotCols, badRow, freeCols, particular, directions };
}

/** RREF as KaTeX with pivots highlighted and the contradictory row in red. */
function texRref(a: SystemAnalysis, dark: boolean): string {
  const n = a.R[0].length - 1;
  const pivotColor = adaptGraphColor('#34d399', dark);
  const badColor = adaptGraphColor('#fb7185', dark);
  const spec = 'c'.repeat(n) + '|c';
  const rows = a.R.map((row, r) =>
    row
      .map((x, c) => {
        const s = fmtNum(x, 2);
        if (r === a.badRow) return `\\color{${badColor}}{\\mathbf{${s}}}`;
        if (a.pivotCols[r] === c && c < n) return `\\color{${pivotColor}}{\\boxed{${s}}}`;
        return s;
      })
      .join(' & ')
  ).join(' \\\\ ');
  return `\\left[\\begin{array}{${spec}} ${rows} \\end{array}\\right]`;
}

function texSolution(a: SystemAnalysis): string {
  const n = a.particular.length;
  const names = ['x_1', 'x_2', 'x_3'].slice(0, n);
  if (a.kind === 'none') return '\\text{Engin lausn: } \\; 0 = ' + fmtNum(a.R[a.badRow][n], 2);
  if (a.kind === 'unique') {
    return `\\mathbf{x} = \\begin{bmatrix} ${a.particular.map((v) => fmtNum(v, 2)).join(' \\\\ ')} \\end{bmatrix}`;
  }
  const params = ['s', 't'];
  const terms = a.directions.map(
    (d, i) => `${params[i]}\\begin{bmatrix} ${d.map((v) => fmtNum(v, 2)).join(' \\\\ ')} \\end{bmatrix}`
  );
  const freeNames = a.freeCols.map((c, i) => `${names[c]} = ${params[i]}`).join(',\\ ');
  return `\\mathbf{x} = \\begin{bmatrix} ${a.particular
    .map((v) => fmtNum(v, 2))
    .join(' \\\\ ')} \\end{bmatrix} + ${terms.join(' + ')} \\quad (${freeNames}\\ \\text{frjáls})`;
}

/** Line a1·x + a2·y = c in ℝ² as a Line2DSpec (null when a = 0). */
function lineSpec2D(row: number[], color: string, label: string): Line2DSpec | null {
  const [a1, a2, c] = row;
  const nn = a1 * a1 + a2 * a2;
  if (nn < 1e-9) return null;
  return {
    dir: [-a2, a1],
    through: [(c * a1) / nn, (c * a2) / nn],
    color,
    width: 2.6,
    label,
  };
}

/** Plane a·x = c in ℝ³ as a Plane3DSpec (null when a = 0). */
function planeSpec3D(row: number[], color: string, label: string): Plane3DSpec | null {
  const nrm: Vec3 = [row[0], row[1], row[2]];
  const nn = dot3(nrm, nrm);
  if (nn < 1e-9) return null;
  const helper: Vec3 = Math.abs(nrm[0]) < 0.9 * Math.sqrt(nn) ? [1, 0, 0] : [0, 1, 0];
  const u = normalize3(cross3(nrm, helper));
  const v = normalize3(cross3(nrm, u));
  return {
    u,
    v,
    origin: scale3(nrm, row[3] / nn),
    size: 3,
    color,
    opacity: 0.16,
    texLabel: label,
  };
}

const CASE_TEXT: Record<Dim, Record<SystemCase, string>> = {
  2: {
    unique:
      'Vendistak í hverjum breytudálki → engin frjáls breyta. Línurnar tvær skerast í nákvæmlega einum punkti.',
    none:
      'Vendistak í aukna dálkinum: röðin [0 0 | c] með c ≠ 0 segir 0 = c. Línurnar eru samsíða og skerast aldrei.',
    infinite:
      'Dálkur án vendistaks → frjáls breyta. Línurnar falla saman, svo hver punktur á línunni er lausn.',
  },
  3: {
    unique:
      'Þrjú vendistök (eitt í hverjum breytudálki). Slétturnar þrjár skerast í einum punkti.',
    none:
      'Röðin [0 0 0 | c] með c ≠ 0 gefur mótsögnina 0 = c. Enginn punktur liggur á öllum þremur sléttunum.',
    infinite:
      'Aðeins tvö vendistök → ein frjáls breyta. Slétturnar skerast eftir sameiginlegri línu.',
  },
};

export const LinearSystemsVisualizer: React.FC<{ dark: boolean }> = ({ dark }) => {
  const [dim, setDim] = useState<Dim>(2);
  const [presetId, setPresetId] = useState<SystemCase | 'custom'>('unique');
  const [aug2, setAug2] = useState<number[][]>(PRESETS[0].aug2.map((r) => [...r]));
  const [aug3, setAug3] = useState<number[][]>(PRESETS[0].aug3.map((r) => [...r]));

  const aug = dim === 2 ? aug2 : aug3;
  const analysis = useMemo(() => analyze(aug), [aug]);

  const selectPreset = (p: SystemPreset) => {
    setPresetId(p.id);
    setAug2(p.aug2.map((r) => [...r]));
    setAug3(p.aug3.map((r) => [...r]));
  };

  const setEntry = (r: number, c: number, val: number) => {
    setPresetId('custom');
    const setter = dim === 2 ? setAug2 : setAug3;
    setter((prev) => prev.map((row, i) => (i === r ? row.map((x, j) => (j === c ? val : x)) : row)));
  };

  // ---- 2D scene (lines) ----
  const scene2D = useMemo(() => {
    const lines: Line2DSpec[] = [];
    aug2.forEach((row, i) => {
      const spec = lineSpec2D(row, ROW_COLORS[i], `L${i === 0 ? '₁' : '₂'}`);
      if (spec) lines.push(spec);
    });
    const points: Point2DSpec[] = [];
    if (dim === 2) {
      const a = analysis;
      if (a.kind === 'unique') {
        points.push({
          pos: [a.particular[0], a.particular[1]] as Vec2,
          color: COL_SOLUTION,
          label: `(${fmtNum(a.particular[0])}, ${fmtNum(a.particular[1])})`,
          radius: 7,
        });
      } else if (a.kind === 'infinite' && a.directions.length === 1) {
        lines.push({
          dir: [a.directions[0][0], a.directions[0][1]],
          through: [a.particular[0], a.particular[1]],
          color: COL_SOLUTION,
          width: 5,
          glow: true,
        });
      }
    }
    return { lines, points };
  }, [aug2, analysis, dim]);

  // ---- 3D scene (planes) ----
  const scene3D = useMemo(() => {
    const planes: Plane3DSpec[] = [];
    aug3.forEach((row, i) => {
      const spec = planeSpec3D(row, ROW_COLORS[i], `\\Pi_${i + 1}`);
      if (spec) planes.push(spec);
    });
    const points: Point3DSpec[] = [];
    const lines: Line3DSpec[] = [];
    if (dim === 3) {
      const a = analysis;
      if (a.kind === 'unique') {
        points.push({
          pos: a.particular as Vec3,
          color: COL_SOLUTION,
          radius: 0.13,
          texLabel: `\\mathbf{x} = (${a.particular.map((v) => fmtNum(v)).join(', ')})`,
        });
      } else if (a.kind === 'infinite' && a.directions.length === 1) {
        lines.push({
          dir: a.directions[0] as Vec3,
          through: a.particular as Vec3,
          color: COL_SOLUTION,
          lineWidth: 5,
          span: 4.5,
          texLabel: '\\text{Lausnalína}',
        });
      }
    }
    return { planes, points, lines };
  }, [aug3, analysis, dim]);

  const kind = analysis.kind;
  const verdict =
    kind === 'unique'
      ? {
          icon: CheckCircle2,
          text: 'Nákvæmlega ein lausn',
          cls: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
        }
      : kind === 'none'
      ? {
          icon: XCircle,
          text: 'Engin lausn (ósamkvæmt)',
          cls: 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300',
        }
      : {
          icon: InfinityIcon,
          text: 'Óendanlega margar lausnir',
          cls: 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300',
        };
  const VerdictIcon = verdict.icon;

  const n = dim;
  const varNames = ['x_1', 'x_2', 'x_3'];
  const equationsTex = aug
    .map((row) => {
      const lhs = row
        .slice(0, n)
        .map((c, j) => ({ c, j }))
        .filter(({ c }) => Math.abs(c) > 1e-9)
        .map(({ c, j }, k) => {
          const sign = c < 0 ? '-' : k === 0 ? '' : '+';
          const mag = Math.abs(c);
          return `${sign} ${mag === 1 ? '' : fmtNum(mag)}${varNames[j]}`;
        })
        .join(' ');
      return `${lhs || '0'} &= ${fmtNum(row[n])}`;
    })
    .join(' \\\\ ');

  return (
    <div className="space-y-3">
      {/* Preset pills + dimension toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 mr-1">
            Tilfelli:
          </span>
          {PRESETS.map((p) => (
            <button
              key={p.id}
              onClick={() => selectPreset(p)}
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
        <div className="inline-flex rounded-lg bg-slate-100 dark:bg-slate-800/80 p-0.5 border border-slate-200 dark:border-slate-700">
          {([2, 3] as const).map((d) => (
            <button
              key={d}
              onClick={() => setDim(d)}
              className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition ${
                dim === d
                  ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-2xs'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {d === 2 ? 'ℝ² (2 línur)' : 'ℝ³ (3 sléttur)'}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* LEFT: graph + verdict */}
        <div className="lg:col-span-8 space-y-2.5">
          {dim === 2 ? (
            <Plane2D
              dark={dark}
              range={5}
              lines={scene2D.lines}
              points={scene2D.points}
              className="h-[400px] xl:h-[460px]"
            />
          ) : (
            <Scene3D
              dark={dark}
              axisLength={4}
              cameraPosition={[6.4, 4.8, 6.4]}
              planes={scene3D.planes}
              points={scene3D.points}
              lines={scene3D.lines}
              className="h-[400px] xl:h-[460px]"
            />
          )}

          <div className={`rounded-xl border px-3.5 py-2.5 ${verdict.cls}`}>
            <div className="flex items-center gap-1.5 text-sm font-bold">
              <VerdictIcon className="h-4 w-4 shrink-0" />
              <span>{verdict.text}</span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
              {CASE_TEXT[dim][kind]}
            </p>
          </div>
        </div>

        {/* RIGHT: augmented matrix, RREF, solution, entry sliders */}
        <div className="math-compact lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-3.5 space-y-3 max-h-[620px] overflow-y-auto">
          <div className="space-y-1">
            <span className="block text-[11px] font-bold text-slate-500 dark:text-slate-400">
              Jöfnuhneppið
            </span>
            <div className="text-[12.5px] text-slate-800 dark:text-slate-100">
              <MathTex tex={`\\begin{aligned} ${equationsTex} \\end{aligned}`} block className="!my-0.5" />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2">
            <div className="rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-2.5 py-1.5">
              <span className="block text-[11px] font-bold text-slate-500 dark:text-slate-400">
                Aukið fylki <MathTex tex="[A \mid \mathbf{b}]" />
              </span>
              <div className="text-[12.5px] text-slate-800 dark:text-slate-100">
                <MathTex tex={texMat(aug, 2, n)} block className="!my-0.5" />
              </div>
            </div>
            <div className="rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-2.5 py-1.5">
              <span className="block text-[11px] font-bold text-slate-500 dark:text-slate-400">
                Rudd stallagerð (RREF) — vendistök innrömmuð
              </span>
              <div className="text-[12.5px] text-slate-800 dark:text-slate-100">
                <MathTex tex={`\\sim ${texRref(analysis, dark)}`} block className="!my-0.5" />
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-indigo-500/30 bg-indigo-500/[0.06] px-2.5 py-1.5">
            <span className="block text-[11px] font-bold text-indigo-700 dark:text-indigo-300">
              Lausnamengi
            </span>
            <div className="text-[12px] text-slate-800 dark:text-slate-100">
              <MathTex tex={texSolution(analysis)} block className="!my-0.5" />
            </div>
          </div>

          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
            <span className="block text-xs font-bold text-slate-700 dark:text-slate-200">
              {dim === 2 ? 'Breyttu stuðlum jöfnuhneppisins:' : 'Hliðraðu sléttunum (hægri hlið b):'}
            </span>
            {dim === 2
              ? aug2.map((row, r) => (
                  <div key={r} className="space-y-1.5">
                    <span className="text-[11px] font-bold" style={{ color: adaptGraphColor(ROW_COLORS[r], dark) }}>
                      Jafna {r + 1}
                    </span>
                    {row.map((val, c) => (
                      <ColorSlider
                        key={c}
                        label={
                          <MathTex tex={c < 2 ? `a_{${r + 1}${c + 1}}` : `b_${r + 1}`} />
                        }
                        value={val}
                        min={-4}
                        max={4}
                        step={0.5}
                        accentColor={ROW_COLORS[r]}
                        onChange={(v) => setEntry(r, c, v)}
                      />
                    ))}
                  </div>
                ))
              : aug3.map((row, r) => (
                  <ColorSlider
                    key={r}
                    label={<MathTex tex={`b_${r + 1} \\text{ (slétta } \\Pi_${r + 1}\\text{)}`} />}
                    value={row[3]}
                    min={-4}
                    max={4}
                    step={0.5}
                    accentColor={ROW_COLORS[r]}
                    onChange={(v) => setEntry(r, 3, v)}
                  />
                ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default LinearSystemsVisualizer;
