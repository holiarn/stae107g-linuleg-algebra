import React, { useMemo, useState } from 'react';
import { ArrowLeftRight, CheckCircle2, AlertTriangle } from 'lucide-react';
import { Mat2, Vec2, mulMat2, mulMat2Vec2, fmtNum } from '../../math/linalg';
import { Plane2D, Polygon2DSpec, Vector2DSpec, BasisGrid2DSpec } from '../../components/Plane2D';
import { MathTex } from '../../components/MathTex';
import { LiveCalcCard, texMat, texNumP } from '../../components/LiveCalcCard';
import { LETTER_J_VERTICES, UNIT_SQUARE_VERTICES } from '../../data/shapes2D';
import { useAnimatedMat2 } from '../../hooks/useAnimatedMat2';

const COL_E1 = '#fb7185';
const COL_E2 = '#34d399';

const IDENTITY: Mat2 = [
  [1, 0],
  [0, 1],
];

interface TransformPreset {
  id: string;
  label: string;
  matrix: Mat2;
}

const TRANSFORMS: TransformPreset[] = [
  { id: 'refl_y', label: 'Speglun um y-ás', matrix: [[-1, 0], [0, 1]] },
  { id: 'shear', label: 'Skekking (shear)', matrix: [[1, 1], [0, 1]] },
  { id: 'rot90', label: 'Snúningur 90°', matrix: [[0, -1], [1, 0]] },
  { id: 'stretch', label: 'Stríkkun (x × 2)', matrix: [[2, 0], [0, 1]] },
  { id: 'proj_x', label: 'Ofanvarp á x-ás', matrix: [[1, 0], [0, 0]] },
];

type Stage = 0 | 1 | 2;

function matEqual(A: Mat2, B: Mat2): boolean {
  return [0, 1].every((i) => [0, 1].every((j) => Math.abs(A[i][j] - B[i][j]) < 1e-9));
}

/**
 * Entry-wise product rows "(AB)_ij = a·b + a·b = value" for the live card
 * (one short line per entry so it fits the narrow control column).
 */
function texProductEntries(A: Mat2, B: Mat2, AB: Mat2): string[] {
  const rows: string[] = [];
  for (const i of [0, 1]) {
    for (const j of [0, 1]) {
      rows.push(
        `(AB)_{${i + 1}${j + 1}} = ${texNumP(A[i][0])}\\cdot${texNumP(B[0][j])} + ${texNumP(
          A[i][1]
        )}\\cdot${texNumP(B[1][j])} = ${fmtNum(AB[i][j])}`
      );
    }
  }
  return rows;
}

const PresetRow: React.FC<{
  label: React.ReactNode;
  selected: string;
  onSelect: (id: string) => void;
}> = ({ label, selected, onSelect }) => (
  <div className="flex flex-wrap items-center gap-1.5">
    <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 mr-1 min-w-[92px]">
      {label}
    </span>
    {TRANSFORMS.map((t) => (
      <button
        key={t.id}
        onClick={() => onSelect(t.id)}
        className={`rounded-full px-3 py-1 text-xs font-bold border transition ${
          selected === t.id
            ? 'bg-indigo-600 text-white border-indigo-500 shadow-xs'
            : 'bg-slate-100 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-indigo-400'
        }`}
      >
        {t.label}
      </button>
    ))}
  </div>
);

export const CompositionVisualizer: React.FC<{ dark: boolean }> = ({ dark }) => {
  const [bId, setBId] = useState('shear');
  const [aId, setAId] = useState('rot90');
  const [stage, setStage] = useState<Stage>(2);
  const [compare, setCompare] = useState(false);

  const B = TRANSFORMS.find((t) => t.id === bId)!.matrix;
  const A = TRANSFORMS.find((t) => t.id === aId)!.matrix;
  const AB = useMemo(() => mulMat2(A, B), [A, B]);
  const BA = useMemo(() => mulMat2(B, A), [A, B]);
  const commute = matEqual(AB, BA);

  // Paths: I → B → AB  (and for comparison I → A → BA)
  const targetMain = stage === 0 ? IDENTITY : stage === 1 ? B : AB;
  const targetCmp = stage === 0 ? IDENTITY : stage === 1 ? A : BA;
  const M = useAnimatedMat2(targetMain);
  const C = useAnimatedMat2(targetCmp);

  // Fixed view range covering every stage of both paths (no jumping mid-animation)
  const range = useMemo(() => {
    let mx = 1;
    for (const T of [B, AB, A, BA]) {
      for (const v of UNIT_SQUARE_VERTICES) {
        const w = mulMat2Vec2(T, v);
        mx = Math.max(mx, Math.abs(w[0]), Math.abs(w[1]));
      }
    }
    return Math.max(2, Math.ceil(mx + 0.6));
  }, [A, B, AB, BA]);

  const polygons = useMemo<Polygon2DSpec[]>(() => {
    const polys: Polygon2DSpec[] = [
      // Ghost of the original J for reference
      {
        vertices: LETTER_J_VERTICES,
        strokeColor: dark ? 'rgba(148, 163, 184, 0.45)' : 'rgba(100, 116, 139, 0.5)',
        strokeWidth: 1.2,
        dashed: true,
      },
      {
        vertices: UNIT_SQUARE_VERTICES.map((v) => mulMat2Vec2(M, v)),
        fillColor: 'rgba(59, 130, 246, 0.16)',
        strokeColor: '#3b82f6',
        strokeWidth: 1.6,
      },
      {
        vertices: LETTER_J_VERTICES.map((v) => mulMat2Vec2(M, v)),
        fillColor: 'rgba(129, 140, 248, 0.72)',
        strokeColor: '#4f46e5',
        strokeWidth: 2,
      },
    ];
    if (compare) {
      polys.push(
        {
          vertices: UNIT_SQUARE_VERTICES.map((v) => mulMat2Vec2(C, v)),
          strokeColor: '#f97316',
          strokeWidth: 1.6,
          dashed: true,
        },
        {
          vertices: LETTER_J_VERTICES.map((v) => mulMat2Vec2(C, v)),
          fillColor: 'rgba(251, 146, 60, 0.38)',
          strokeColor: '#ea580c',
          strokeWidth: 2,
          dashed: true,
        }
      );
    }
    return polys;
  }, [M, C, compare, dark]);

  const vectors = useMemo<Vector2DSpec[]>(() => {
    const e1: Vec2 = [M[0][0], M[1][0]];
    const e2: Vec2 = [M[0][1], M[1][1]];
    return [
      { to: e1, color: COL_E1, label: 'T(e₁)', width: 2.8 },
      { to: e2, color: COL_E2, label: 'T(e₂)', width: 2.8 },
    ];
  }, [M]);

  const grids = useMemo<BasisGrid2DSpec[]>(
    () => [
      {
        b1: [M[0][0], M[1][0]],
        b2: [M[0][1], M[1][1]],
        color: dark ? 'rgba(99, 102, 241, 0.2)' : 'rgba(79, 70, 229, 0.18)',
        count: 8,
      },
    ],
    [M, dark]
  );

  const stageLabels: Record<Stage, string> = {
    0: '0. Upphaf',
    1: '1. Eftir B',
    2: '2. Eftir AB',
  };

  const stageTex =
    stage === 0
      ? '\\mathbf{x}'
      : stage === 1
      ? 'B\\mathbf{x}'
      : 'A(B\\mathbf{x}) = (AB)\\mathbf{x}';

  return (
    <div className="space-y-3">
      {/* Transformation pickers */}
      <div className="space-y-2 pb-2.5 border-b border-slate-200 dark:border-slate-800">
        <PresetRow
          label={
            <span>
              Fyrst <MathTex tex="B" />:
            </span>
          }
          selected={bId}
          onSelect={setBId}
        />
        <PresetRow
          label={
            <span>
              Síðan <MathTex tex="A" />:
            </span>
          }
          selected={aId}
          onSelect={setAId}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* LEFT: graph + stage controls */}
        <div className="lg:col-span-8 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-lg bg-slate-100 dark:bg-slate-800/80 p-0.5 border border-slate-200 dark:border-slate-700">
              {([0, 1, 2] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => setStage(s)}
                  className={`rounded-md px-3 py-1 text-xs font-bold transition ${
                    stage === s
                      ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-2xs'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {stageLabels[s]}
                </button>
              ))}
            </div>
            <button
              onClick={() => setCompare((c) => !c)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1 text-xs font-bold transition ${
                compare
                  ? 'border-orange-500/50 bg-orange-500/15 text-orange-700 dark:text-orange-300'
                  : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-orange-400'
              }`}
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
              <span>Samanburður: AB vs. BA</span>
            </button>
          </div>

          <Plane2D
            dark={dark}
            range={range}
            customGrids={grids}
            polygons={polygons}
            vectors={vectors}
            faintStandardGrid
            className="h-[400px] xl:h-[460px]"
          />

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-4 rounded-sm bg-indigo-400/80 border border-indigo-600" />
              Leið <MathTex tex="\mathbf{x} \to B\mathbf{x} \to AB\mathbf{x}" />
            </span>
            {compare && (
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-4 rounded-sm bg-orange-400/40 border border-dashed border-orange-600" />
                Leið <MathTex tex="\mathbf{x} \to A\mathbf{x} \to BA\mathbf{x}" />
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-4 rounded-sm border border-dashed border-slate-400" />
              Upphaflega J-ið
            </span>
          </div>
        </div>

        {/* RIGHT: matrices + live product */}
        <div className="math-compact lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-3.5 space-y-3 max-h-[620px] overflow-y-auto">
          <div className="rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-2.5 py-1.5 text-center">
            <span className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 text-left">
              Núverandi mynd
            </span>
            <MathTex tex={stageTex} block className="!my-0.5 text-[13px]" />
          </div>

          <div className="grid grid-cols-2 gap-2 text-[12.5px] text-slate-800 dark:text-slate-100">
            {(
              [
                ['B', B, 'fyrst'],
                ['A', A, 'síðan'],
                ['AB', AB, 'B fyrst, svo A'],
                ['BA', BA, 'A fyrst, svo B'],
              ] as const
            ).map(([name, mat, note]) => (
              <div
                key={name}
                className={`rounded-lg border px-2 py-1.5 ${
                  name === 'BA' && compare
                    ? 'border-orange-500/40 bg-orange-500/[0.06]'
                    : name === 'AB'
                    ? 'border-indigo-500/40 bg-indigo-500/[0.06]'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                }`}
              >
                <span className="block text-[10.5px] font-semibold text-slate-500 dark:text-slate-400">
                  {note}
                </span>
                <MathTex tex={`${name} = ${texMat(mat)}`} block className="!my-0.5" />
              </div>
            ))}
          </div>

          <div
            className={`rounded-lg border px-3 py-2 text-xs ${
              commute
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200'
                : 'border-rose-500/40 bg-rose-500/10 text-rose-800 dark:text-rose-200'
            }`}
          >
            <div className="flex items-center gap-1.5 font-bold">
              {commute ? (
                <CheckCircle2 className="h-3.5 w-3.5" />
              ) : (
                <AlertTriangle className="h-3.5 w-3.5" />
              )}
              <MathTex tex={commute ? 'AB = BA' : 'AB \\neq BA'} />
            </div>
            <p className="mt-1 leading-relaxed text-slate-700 dark:text-slate-300">
              {commute
                ? 'Í þessu tilviki víxlast fylkin — en það er undantekning, ekki regla!'
                : 'Röðin skiptir máli: fylkjamargföldun er ekki víxlin. Kveiktu á samanburði til að sjá muninn.'}
            </p>
          </div>

          <LiveCalcCard
            caption={
              <>
                Stak <MathTex tex="(AB)_{ij}" /> = lína <MathTex tex="i" /> í <MathTex tex="A" /> sinnum
                dálkur <MathTex tex="j" /> í <MathTex tex="B" />.
              </>
            }
            lines={[...texProductEntries(A, B, AB), `AB = ${texMat(AB)}`]}
            footer={
              <span className="text-slate-600 dark:text-slate-300">
                <MathTex tex="(AB)\mathbf{x} = A(B\mathbf{x})" /> — fylkið lengst til hægri verkar fyrst.{' '}
                <MathTex tex={`\\det(AB) = ${fmtNum(AB[0][0] * AB[1][1] - AB[0][1] * AB[1][0])}`} />
              </span>
            }
          />
        </div>
      </div>
    </div>
  );
};

export default CompositionVisualizer;
