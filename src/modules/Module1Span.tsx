import React, { useState, useEffect, useMemo } from 'react';
import {
  Vec3,
  add3,
  scale3,
  isInSpan3D,
  spanGeometry3D,
  fmtNum,
} from '../math/linalg';
import {
  Scene3D,
  Vector3DSpec,
  Plane3DSpec,
  Line3DSpec,
  Point3DSpec,
  Segment3DSpec,
} from '../components/Scene3D';
import { MathTex } from '../components/MathTex';
import { adaptGraphColor } from '../utils/graphTheme';
import { ModuleShell, ExamBridgeData } from '../components/ModuleShell';
import { ChallengeHUD, MicroChallenge } from '../components/ChallengeHUD';
import { ColorSlider } from '../components/ColorSlider';
import { LiveCalcCard, texCol, texNumP } from '../components/LiveCalcCard';
import { LinearSystemsVisualizer } from './visualizers/LinearSystemsVisualizer';
import { MODULE_1_QUESTIONS } from '../data/quizzes';
import { ModuleId, QuizScore } from '../hooks/useProgress';
import {
  CheckCircle2,
  XCircle,
  Box,
  Sparkles,
  Eye,
  EyeOff,
} from 'lucide-react';

// Consistent vector colors matching ColorSliders & 3D arrows
const COL_V1 = '#38bdf8'; // Sky
const COL_V2 = '#34d399'; // Emerald
const COL_V3 = '#a78bfa'; // Violet
const COL_Y = '#fbbf24'; // Amber/Gold

interface SpanPreset {
  id: string;
  label: string;
  tooltip: string;
  v1: Vec3;
  v2: Vec3;
  v3: Vec3;
  b: Vec3;
  hasHSlider?: boolean;
  initialH?: number;
}

const SPAN_PRESETS: SpanPreset[] = [
  {
    id: 'indep_r3',
    label: 'Óháðir í ℝ³',
    tooltip: 'v₁=(1,2,3), v₂=(1,1,1), v₃=(1,2,1) — Spanna allt ℝ³',
    v1: [1, 2, 3],
    v2: [1, 1, 1],
    v3: [1, 2, 1],
    b: [2, 3, 3],
  },
  {
    id: 'dep_plane',
    label: 'Háðir (Slétta)',
    tooltip: 'v₁=(1,2,3), v₂=(1,1,1), v₃=(3,2,1) = 4v₂ - v₁ (vídd 2)',
    v1: [1, 2, 3],
    v2: [1, 1, 1],
    v3: [3, 2, 1],
    b: [2, 3, 4],
  },
  {
    id: 'h_exam',
    label: 'h-prófdæmið',
    tooltip: 'v₁=(1,2,3), v₂=(3,7,8), v₃=(1,1,h) — Háðir þegar h = 4',
    v1: [1, 2, 3],
    v2: [3, 7, 8],
    v3: [1, 1, 2],
    b: [2, 5, 5],
    hasHSlider: true,
    initialH: 2,
  },
  {
    id: 'xz_plane',
    label: 'xz-sléttan',
    tooltip: 'v₁=(1,0,0), v₂=(0,0,1), v₃=(1,0,1)',
    v1: [1, 0, 0],
    v2: [0, 0, 1],
    v3: [1, 0, 1],
    b: [2, 0, 1.5],
  },
];

function buildCubeSegments(halfSize: number, color: string): Segment3DSpec[] {
  const s = halfSize;
  const corners: Vec3[] = [
    [-s, -s, -s],
    [s, -s, -s],
    [s, s, -s],
    [-s, s, -s],
    [-s, -s, s],
    [s, -s, s],
    [s, s, s],
    [-s, s, s],
  ];
  const pairs: Array<[number, number]> = [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 0],
    [4, 5],
    [5, 6],
    [6, 7],
    [7, 4],
    [0, 4],
    [1, 5],
    [2, 6],
    [3, 7],
  ];
  return pairs.map(([i, j]) => ({
    from: corners[i],
    to: corners[j],
    color,
    dashed: true,
    lineWidth: 1.2,
  }));
}

export interface Module1SpanProps {
  dark: boolean;
  completedChallenges: Record<string, boolean>;
  quizScore?: QuizScore;
  onCompleteChallenge: (id: string) => void;
  onAnswerQuestion: (
    moduleId: ModuleId,
    questionId: string,
    selectedIdx: number,
    correctIdx: number,
    totalQuestions: number,
    allQuestions: Array<{ id: string; correctIndex: number }>
  ) => void;
  onResetQuiz: (moduleId: ModuleId) => void;
}

export const Module1Span: React.FC<Module1SpanProps> = ({
  dark,
  completedChallenges,
  quizScore,
  onCompleteChallenge,
  onAnswerQuestion,
  onResetQuiz,
}) => {
  const [numVectors, setNumVectors] = useState<2 | 3>(3);
  const [activePreset, setActivePreset] = useState<string>('indep_r3');
  const [v1, setV1] = useState<Vec3>([1, 2, 3]);
  const [v2, setV2] = useState<Vec3>([1, 1, 1]);
  const [v3, setV3] = useState<Vec3>([1, 2, 1]);
  const [hVal, setHVal] = useState<number>(2);

  const [weights, setWeights] = useState<[number, number, number]>([1, 0.5, 0.5]);
  const [showTargetB, setShowTargetB] = useState<boolean>(true);
  const [targetB, setTargetB] = useState<Vec3>([2, 3, 3]);

  // Sub-tab: 3D span explorer vs. linear systems (3 cases)
  const [subTab, setSubTab] = useState<'span' | 'systems'>('span');

  // Right-column compact tab switcher
  const [controlTab, setControlTab] = useState<'weights' | 'coords'>('weights');
  const [selectedEditVec, setSelectedEditVec] = useState<'v1' | 'v2' | 'v3' | 'b'>('b');

  const activeVectors = useMemo<Vec3[]>(
    () => (numVectors === 3 ? [v1, v2, v3] : [v1, v2]),
    [numVectors, v1, v2, v3]
  );

  const spanGeom = useMemo(
    () => spanGeometry3D(activeVectors),
    [activeVectors]
  );

  const spanCheck = useMemo(
    () => isInSpan3D(activeVectors, targetB),
    [activeVectors, targetB]
  );

  const isLinearlyIndependent = spanGeom.dim === activeVectors.length;

  const comboSteps = useMemo(() => {
    const p1 = scale3(v1, weights[0]);
    const p12 = add3(p1, scale3(v2, weights[1]));
    const y = numVectors === 3 ? add3(p12, scale3(v3, weights[2])) : p12;
    return { p1, p12, y };
  }, [v1, v2, v3, weights, numVectors]);

  // Auto-check Micro-challenges
  useEffect(() => {
    if (numVectors === 3 && spanGeom.dim === 2) {
      onCompleteChallenge('m1_c1');
    }
  }, [numVectors, spanGeom.dim, onCompleteChallenge]);

  useEffect(() => {
    if (activePreset === 'h_exam' && Math.abs(hVal - 4) < 0.05) {
      onCompleteChallenge('m1_c2');
    }
  }, [activePreset, hVal, onCompleteChallenge]);

  useEffect(() => {
    if (showTargetB && spanGeom.dim === 2 && !spanCheck.consistent) {
      onCompleteChallenge('m1_c3');
    }
  }, [showTargetB, spanGeom.dim, spanCheck.consistent, onCompleteChallenge]);

  const handleSelectPreset = (preset: SpanPreset) => {
    setActivePreset(preset.id);
    setNumVectors(3);
    setV1([...preset.v1]);
    setV2([...preset.v2]);
    if (preset.hasHSlider) {
      const h0 = preset.initialH ?? 2;
      setHVal(h0);
      setV3([preset.v3[0], preset.v3[1], h0]);
    } else {
      setV3([...preset.v3]);
    }
    setTargetB([...preset.b]);
  };

  const handleHChange = (nextH: number) => {
    setHVal(nextH);
    setV3([1, 1, nextH]);
  };

  const handleSnapWeightsToB = () => {
    if (!spanCheck.consistent || !spanCheck.weights) return;
    setWeights([
      Math.max(-3, Math.min(3, spanCheck.weights[0] ?? 0)),
      Math.max(-3, Math.min(3, spanCheck.weights[1] ?? 0)),
      Math.max(-3, Math.min(3, spanCheck.weights[2] ?? 0)),
    ]);
  };

  const maxCoord = useMemo(() => {
    const vals = [
      ...v1,
      ...v2,
      ...(numVectors === 3 ? v3 : []),
      ...(showTargetB ? targetB : []),
      ...comboSteps.y,
    ].map(Math.abs);
    return Math.max(4, Math.min(8, Math.ceil(Math.max(...vals))));
  }, [v1, v2, v3, numVectors, showTargetB, targetB, comboSteps.y]);

  // 3D Scene Specs with direct tip dragging on v1, v2, v3, and b
  const sceneData = useMemo(() => {
    const vectors: Vector3DSpec[] = [
      {
        to: v1,
        color: COL_V1,
        texLabel: '\\mathbf{v}_1',
        dragSnap: 0.5,
        dragBounds: 4,
        onDrag: (pos) => {
          setActivePreset('custom');
          setV1(pos);
        },
      },
      {
        to: v2,
        color: COL_V2,
        texLabel: '\\mathbf{v}_2',
        dragSnap: 0.5,
        dragBounds: 4,
        onDrag: (pos) => {
          setActivePreset('custom');
          setV2(pos);
        },
      },
    ];
    if (numVectors === 3) {
      vectors.push({
        to: v3,
        color: COL_V3,
        texLabel: '\\mathbf{v}_3',
        dragSnap: 0.5,
        dragBounds: 4,
        onDrag: (pos) => {
          setActivePreset('custom');
          setV3(pos);
        },
      });
    }

    vectors.push({
      to: comboSteps.y,
      color: COL_Y,
      texLabel: '\\mathbf{y}',
      radius: 0.045,
    });

    if (showTargetB) {
      vectors.push({
        to: targetB,
        color: spanCheck.consistent ? '#22c55e' : '#fb7185',
        texLabel: '\\mathbf{b}',
        dashed: true,
        dragSnap: 0.5,
        dragBounds: 4,
        onDrag: (pos) => setTargetB(pos),
      });
    }

    const segments: Segment3DSpec[] = [
      { from: [0, 0, 0], to: comboSteps.p1, color: COL_V1, dashed: true, lineWidth: 1.8 },
      { from: comboSteps.p1, to: comboSteps.p12, color: COL_V2, dashed: true, lineWidth: 1.8 },
    ];
    if (numVectors === 3) {
      segments.push({
        from: comboSteps.p12,
        to: comboSteps.y,
        color: COL_V3,
        dashed: true,
        lineWidth: 1.8,
      });
    }

    const lines: Line3DSpec[] = [];
    const planes: Plane3DSpec[] = [];
    const points: Point3DSpec[] = [];

    if (spanGeom.kind === 'point') {
      points.push({
        pos: [0, 0, 0],
        color: '#38bdf8',
        radius: 0.14,
        texLabel: '\\text{Span} = \\{\\mathbf{0}\\}',
      });
    } else if (spanGeom.kind === 'line') {
      lines.push({
        dir: spanGeom.basis[0],
        span: maxCoord * 1.15,
        color: '#38bdf8',
        lineWidth: 3.2,
        texLabel: '\\text{Span (1D lína)}',
      });
    } else if (spanGeom.kind === 'plane') {
      planes.push({
        u: spanGeom.basis[0],
        v: spanGeom.basis[1],
        size: maxCoord * 0.95,
        color: '#06b6d4',
        opacity: 0.2,
        texLabel: '\\text{Span (2D slétta)}',
      });
    } else if (spanGeom.kind === 'space') {
      segments.push(
        ...buildCubeSegments(
          maxCoord * 0.65,
          dark ? 'rgba(99, 102, 241, 0.35)' : 'rgba(79, 70, 229, 0.35)'
        )
      );
    }

    return { vectors, segments, lines, planes, points };
  }, [
    v1,
    v2,
    v3,
    numVectors,
    comboSteps,
    showTargetB,
    targetB,
    spanCheck.consistent,
    spanGeom,
    maxCoord,
    dark,
  ]);

  const liveHitsB =
    Math.abs(comboSteps.y[0] - targetB[0]) < 1e-6 &&
    Math.abs(comboSteps.y[1] - targetB[1]) < 1e-6 &&
    Math.abs(comboSteps.y[2] - targetB[2]) < 1e-6;

  const currentEditableVec: Vec3 =
    selectedEditVec === 'v1'
      ? v1
      : selectedEditVec === 'v2'
      ? v2
      : selectedEditVec === 'v3'
      ? v3
      : targetB;

  const currentEditAccent =
    selectedEditVec === 'v1'
      ? COL_V1
      : selectedEditVec === 'v2'
      ? COL_V2
      : selectedEditVec === 'v3'
      ? COL_V3
      : COL_Y;

  const updateSelectedVecCoord = (coordIdx: 0 | 1 | 2, val: number) => {
    if (selectedEditVec === 'b') {
      setTargetB((prev) => {
        const next: Vec3 = [...prev];
        next[coordIdx] = val;
        return next;
      });
      return;
    }
    setActivePreset('custom');
    const setter =
      selectedEditVec === 'v1' ? setV1 : selectedEditVec === 'v2' ? setV2 : setV3;
    setter((prev) => {
      const next: Vec3 = [...prev];
      next[coordIdx] = val;
      return next;
    });
  };

  const challenges: MicroChallenge[] = [
    {
      id: 'm1_c1',
      title: '2D sléttu-spann úr 3 vigrum',
      description:
        'Búðu til 3 vigra í $\\mathbb{R}^3$ sem spanna aðeins sléttu (vídd $= 2$).',
      hint: 'Prófaðu forstillinguna „Háðir (Slétta)“ eða dragðu $\\mathbf{v}_3$ ofan í sléttu $\\mathbf{v}_1$ og $\\mathbf{v}_2$.',
      completed: Boolean(completedChallenges['m1_c1']),
    },
    {
      id: 'm1_c2',
      title: 'Línulegt hæði í h-prófdæminu',
      description:
        "Notaðu 'h-prófdæmið' og finndu gildið á $h$ þannig að vigrarnir verði línulega háðir.",
      hint: 'Veldu „h-prófdæmið“ efst og dragðu $h$-stikann þar til 3D spannið hrynur í sléttu ($h = 4$).',
      completed: Boolean(completedChallenges['m1_c2']),
    },
    {
      id: 'm1_c3',
      title: 'Ósamkvæmt jöfnuhneppi í 3D',
      description:
        'Færðu markvigurinn $\\mathbf{b}$ út fyrir 2D sléttu-spannið svo jafnan $A\\mathbf{x} = \\mathbf{b}$ verði ósamkvæm.',
      hint: 'Veldu t.d. „xz-sléttan“ og dragðu örvaroddinn á $\\mathbf{b}$ út af sléttunni (þar sem $b_2 \\neq 0$).',
      completed: Boolean(completedChallenges['m1_c3']),
    },
  ];

  const examBridge: ExamBridgeData = {
    theoremTitle: 'Hvernig birtist þetta á lokaprófi? (Kaflar 1.3–1.7)',
    theoremStatement:
      'Til að prófa **línulegt óhæði** vigra $\\mathbf{v}_1, \\dots, \\mathbf{v}_k$: settu þá sem dálka í fylki $A$, beittu Gauss-eyðingu í stallaform og athugaðu hvort **vendistak sé í hverjum einasta dálki** (engar frjálsar breytur). Fyrir $n$ vigra í $\\mathbb{R}^n$ jafngildir þetta $\\det(A) \\neq 0$. Mundu einnig gullnu regluna: Ef fjöldi vigra er meiri en vídd rúmsins ($k > m$ í $\\mathbb{R}^m$) eru þeir **ALLTAF línulega háðir** — engra útreikninga er þörf!',
    verificationTitle: 'Handvirk prófsannreyning á lausn eða hæðisvenslum',
    verificationSteps: [
      'Ef þú finnur lausn $\\mathbf{x} = (c_1, \\dots, c_k)$ á $A\\mathbf{x} = \\mathbf{b}$, stingdu tölunum aftur inn í $c_1\\mathbf{v}_1 + \\dots + c_k\\mathbf{v}_k$ og staðfestu að útkoman sé nákvæmlega $\\mathbf{b}$.',
      'Ef vigrarnir eru línulega háðir, finndu ótrivial lausn á $A\\mathbf{c} = \\mathbf{0}$ og sannreyndu að $c_1\\mathbf{v}_1 + \\dots + c_k\\mathbf{v}_k = \\mathbf{0}$.',
      'Athugaðu síðasta dálk aukna fylkisins $[A \\mid \\mathbf{b}]$: vendistak þar þýðir $0 = 1 \\implies \\mathbf{b} \\notin \\text{Col } A$.',
    ],
    verificationFormulaTex:
      'A\\mathbf{x} = \\mathbf{b} \\text{ samkvæmt} \\iff \\mathbf{b} \\in \\text{Col } A = \\text{Span}\\{\\mathbf{v}_1, \\dots, \\mathbf{v}_k\\}',
    examTip:
      'Í dæmum með stika $h$ (eins og h-prófdæminu): notaðu línureikning til að einangra $h$ neðst í hægra horninu í stað þess að reikna stóra $3 \\times 3$ ákveðu í blindni — það minnkar líkur á formerkjavillum til muna!',
  };

  return (
    <ModuleShell
      moduleId="mod1"
      moduleNumber={1}
      subtitle="Rúmfræðileg 3D sýn á línulegar samantektir, vídd spanns (punktur, lína, slétta eða allt ℝ³) og hvenær jafnan Ax = b hefur lausn."
      connectionText={
        'Þetta er grunnurinn að öllu námskeiðinu. Að leysa jöfnuhneppið $A\\mathbf{x} = \\mathbf{b}$ er **rúmfræðilega sama spurningin** og hvort $\\mathbf{b}$ liggi í $\\text{Span}\\{\\mathbf{a}_1, \\dots, \\mathbf{a}_n\\}$, spanni dálka $A$: lausnin $\\mathbf{x} = (x_1, \\dots, x_n)$ geymir einmitt vigtirnar í $x_1\\mathbf{a}_1 + \\dots + x_n\\mathbf{a}_n = \\mathbf{b}$. Gauss-eyðing (vendistök) svarar báðum spurningunum í einu.'
      }
      coreIdeaText={
        '**Línuleg samantekt** vigranna $\\mathbf{v}_1, \\dots, \\mathbf{v}_k$ er sérhver vigur af gerðinni $\\mathbf{y} = c_1\\mathbf{v}_1 + \\dots + c_k\\mathbf{v}_k$. Mengi allra slíkra samantekta nefnist **spann** þeirra, $\\text{Span}\\{\\mathbf{v}_1, \\dots, \\mathbf{v}_k\\}$. Vigrarnir eru **línulega óháðir** ef enginn þeirra liggur þegar í spanni hinna (þ.e. $c_1\\mathbf{v}_1 + \\dots + c_k\\mathbf{v}_k = \\mathbf{0}$ hefur aðeins núlllausnina) — þá bætir hver nýr vigur við nýrri vídd!'
      }
      coreFormulaTex={
        'A\\mathbf{x} = \\mathbf{b} \\text{ hefur lausn} \\;\\Longleftrightarrow\\; \\mathbf{b} \\in \\text{Col } A = \\text{Span}\\{\\mathbf{v}_1, \\dots, \\mathbf{v}_k\\}'
      }
      coreFormulaCaption={
        'Dálkar fylkisins $A$ eru vigrarnir $\\mathbf{v}_1, \\dots, \\mathbf{v}_k$, og lausnarvigurinn $\\mathbf{x}$ geymir vigtirnar $c_1, \\dots, c_k$.'
      }
      challenges={challenges}
      examBridge={examBridge}
      questions={MODULE_1_QUESTIONS}
      quizScore={quizScore}
      onAnswerQuestion={onAnswerQuestion}
      onResetQuiz={onResetQuiz}
    >
      <div className="space-y-3">
        {/* Sub-tab switcher */}
        <div className="inline-flex rounded-lg bg-slate-200/70 dark:bg-slate-900 p-1 border border-slate-200 dark:border-slate-800">
          {(
            [
              ['span', 'Spann & óhæði (3D)'],
              ['systems', 'Jöfnuhneppi (3 tilfelli)'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setSubTab(key)}
              className={`rounded-md px-3 py-1.5 text-xs font-bold transition ${
                subTab === key
                  ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-300 shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {subTab === 'systems' ? (
          <LinearSystemsVisualizer dark={dark} />
        ) : (
        <>
        {/* Compact Top Preset & Mode Pill Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 mr-1">
              Forstillingar:
            </span>
            {SPAN_PRESETS.map((p) => {
              const active = activePreset === p.id;
              return (
                <button
                  key={p.id}
                  onClick={() => handleSelectPreset(p)}
                  title={p.tooltip}
                  className={`rounded-full px-3 py-1 text-xs font-bold border transition ${
                    active
                      ? 'bg-indigo-600 text-white border-indigo-500 shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-indigo-400'
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <div className="inline-flex rounded-lg bg-slate-100 dark:bg-slate-800/80 p-0.5 border border-slate-200 dark:border-slate-700">
              <button
                onClick={() => setNumVectors(2)}
                className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition ${
                  numVectors === 2
                    ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-2xs'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                2 vigrar
              </button>
              <button
                onClick={() => setNumVectors(3)}
                className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition ${
                  numVectors === 3
                    ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-2xs'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                3 vigrar
              </button>
            </div>

            <button
              onClick={() => setShowTargetB((s) => !s)}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                showTargetB
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                  : 'border-slate-300 dark:border-slate-700 text-slate-500 dark:text-slate-400'
              }`}
            >
              {showTargetB ? (
                <Eye className="h-3.5 w-3.5" />
              ) : (
                <EyeOff className="h-3.5 w-3.5" />
              )}
              <span>Markvigur b</span>
            </button>
          </div>
        </div>

        {/* Inline compact h-Exam Slider when h_exam preset is active */}
        {activePreset === 'h_exam' && (
          <div className="rounded-xl border border-amber-500/50 bg-amber-500/10 px-3.5 py-2 flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white shrink-0">
              <Sparkles className="h-4 w-4 text-amber-500" />
              <span>Stiki</span>
              <MathTex tex="h" />
              <span>í</span>
              <MathTex tex="\mathbf{v}_3 = (1, 1, h)" />
            </div>
            <div className="flex-1 min-w-[160px]">
              <input
                type="range"
                min={0}
                max={8}
                step={0.25}
                value={hVal}
                onChange={(e) => handleHChange(Number(e.target.value))}
                style={{ accentColor: '#f59e0b' }}
                className="w-full"
              />
            </div>
            <span
              className={`rounded-md px-2 py-0.5 font-mono text-xs font-bold shrink-0 ${
                Math.abs(hVal - 4) < 0.05
                  ? 'bg-emerald-600 text-white'
                  : 'bg-amber-600 text-white'
              }`}
            >
              h = {fmtNum(hVal, 2)}{' '}
              {Math.abs(hVal - 4) < 0.05 ? '→ Háðir!' : '→ Óháðir'}
            </span>
          </div>
        )}

        {/* 2-Column Cockpit Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* LEFT: ChallengeHUD + 3D Canvas + Compact Live Metrics Strip */}
          <div className="lg:col-span-8 space-y-2.5">
            <ChallengeHUD challenges={challenges} />

            <div className="relative">
              <Scene3D
                dark={dark}
                axisLength={maxCoord}
                cameraPosition={[maxCoord * 1.45, maxCoord * 1.1, maxCoord * 1.45]}
                vectors={sceneData.vectors}
                segments={sceneData.segments}
                lines={sceneData.lines}
                planes={sceneData.planes}
                points={sceneData.points}
                className="h-[400px] xl:h-[460px]"
              />

              {spanGeom.kind === 'space' && (
                <div className="pointer-events-none absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600/90 px-2.5 py-1 text-xs font-bold text-white shadow-sm backdrop-blur-xs">
                  <Box className="h-3.5 w-3.5" />
                  <span>Spannar allt ℝ³</span>
                </div>
              )}
            </div>

            {/* Compact Live Metrics Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 px-3 py-2">
                <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  Vídd spanns
                </div>
                <div className="font-mono text-sm font-extrabold text-indigo-600 dark:text-indigo-400">
                  {spanGeom.dim}{' '}
                  <span className="font-sans text-[11px] font-medium text-slate-500">
                    (
                    {spanGeom.dim === 0
                      ? 'punktur'
                      : spanGeom.dim === 1
                      ? 'lína'
                      : spanGeom.dim === 2
                      ? 'slétta'
                      : 'allt ℝ³'}
                    )
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 px-3 py-2">
                <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  Línulegt óhæði
                </div>
                <div
                  className={`text-xs font-bold mt-0.5 ${
                    isLinearlyIndependent
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {isLinearlyIndependent ? 'Línulega óháðir' : 'Línulega háðir'}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 px-3 py-2">
                <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  Vendistök
                </div>
                <div className="font-mono text-sm font-extrabold text-slate-900 dark:text-white">
                  {spanGeom.dim} / {activeVectors.length}
                </div>
              </div>

              <div
                className={`rounded-xl border px-3 py-2 ${
                  spanCheck.consistent
                    ? 'border-emerald-500/40 bg-emerald-500/10'
                    : 'border-rose-500/40 bg-rose-500/10'
                }`}
              >
                <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  Jafnan <MathTex tex="A\mathbf{x} = \mathbf{b}" />
                </div>
                <div
                  className={`mt-0.5 flex items-center gap-1 text-xs font-bold ${
                    spanCheck.consistent
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : 'text-rose-700 dark:text-rose-300'
                  }`}
                >
                  {spanCheck.consistent ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      <span>Samkvæmt</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="h-3.5 w-3.5 shrink-0" />
                      <span>Ósamkvæmt</span>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT: Compact Tabbed Control Panel */}
          <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-3.5 space-y-3.5 max-h-[620px] overflow-y-auto">
            <LiveCalcCard
              caption={
                <>
                  Línuleg samantekt með núverandi vigtum <MathTex tex="c_i" />:
                </>
              }
              lines={[
                [
                  `${texNumP(weights[0])}${texCol(v1)}`,
                  `${texNumP(weights[1])}${texCol(v2)}`,
                  ...(numVectors === 3 ? [`${texNumP(weights[2])}${texCol(v3)}`] : []),
                ].join(' + ') + ` = ${texCol(comboSteps.y)} = \\mathbf{y}`,
              ]}
              footer={
                showTargetB ? (
                  liveHitsB ? (
                    <span className="text-emerald-700 dark:text-emerald-300">
                      ✓ <MathTex tex="\mathbf{y} = \mathbf{b}" /> — vigtirnar eru lausn á{' '}
                      <MathTex tex="A\mathbf{x} = \mathbf{b}" />!
                    </span>
                  ) : (
                    <span className="text-slate-600 dark:text-slate-300">
                      <MathTex tex="\mathbf{y} \neq \mathbf{b}" />
                      {spanCheck.consistent
                        ? ' — stilltu vigtirnar (eða smelltu á „Hitta á b“).'
                        : ' — b er utan spannsins, svo engar vigtir duga.'}
                    </span>
                  )
                ) : undefined
              }
            />

            <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-200/70 dark:bg-slate-900 p-1">
              <button
                onClick={() => setControlTab('weights')}
                className={`rounded-md py-1.5 text-xs font-bold transition ${
                  controlTab === 'weights'
                    ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-300 shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Vigtir (<MathTex tex="\mathbf{y}" />)
              </button>
              <button
                onClick={() => setControlTab('coords')}
                className={`rounded-md py-1.5 text-xs font-bold transition ${
                  controlTab === 'coords'
                    ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-300 shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Hnit vigra
              </button>
            </div>

            {controlTab === 'weights' ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    Vigtir samantektar:{' '}
                    <MathTex tex="\mathbf{y} = \sum c_i \mathbf{v}_i" />
                  </span>
                  {showTargetB && spanCheck.consistent && (
                    <button
                      onClick={handleSnapWeightsToB}
                      className="rounded-lg bg-emerald-600 px-2 py-1 text-[11px] font-bold text-white hover:bg-emerald-500 transition shrink-0"
                    >
                      Hitta á <MathTex tex="\mathbf{b}" />
                    </button>
                  )}
                </div>

                <ColorSlider
                  label={<MathTex tex="c_1 \text{ (vigt á }\mathbf{v}_1\text{)}" />}
                  value={weights[0]}
                  min={-3}
                  max={3}
                  step={0.25}
                  accentColor={COL_V1}
                  onChange={(val) => setWeights([val, weights[1], weights[2]])}
                />

                <ColorSlider
                  label={<MathTex tex="c_2 \text{ (vigt á }\mathbf{v}_2\text{)}" />}
                  value={weights[1]}
                  min={-3}
                  max={3}
                  step={0.25}
                  accentColor={COL_V2}
                  onChange={(val) => setWeights([weights[0], val, weights[2]])}
                />

                {numVectors === 3 && (
                  <ColorSlider
                    label={<MathTex tex="c_3 \text{ (vigt á }\mathbf{v}_3\text{)}" />}
                    value={weights[2]}
                    min={-3}
                    max={3}
                    step={0.25}
                    accentColor={COL_V3}
                    onChange={(val) => setWeights([weights[0], weights[1], val])}
                  />
                )}

                <div className="rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-2 flex items-center justify-between text-xs font-mono">
                  <span className="font-sans text-slate-600 dark:text-slate-400">
                    Útkoma <MathTex tex="\mathbf{y}" />:
                  </span>
                  <span className="font-bold" style={{ color: adaptGraphColor(COL_Y, dark) }}>
                    ({fmtNum(comboSteps.y[0], 2)}, {fmtNum(comboSteps.y[1], 2)},{' '}
                    {fmtNum(comboSteps.y[2], 2)})
                  </span>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <span className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                  Veldu vigur til að fínstilla (eða dragðu í 3D):
                </span>

                <div className="grid grid-cols-4 gap-1.5">
                  {(
                    [
                      ['v1', '\\mathbf{v}_1', COL_V1],
                      ['v2', '\\mathbf{v}_2', COL_V2],
                      ...(numVectors === 3
                        ? ([['v3', '\\mathbf{v}_3', COL_V3]] as const)
                        : []),
                      ['b', '\\mathbf{b}', COL_Y],
                    ] as const
                  ).map(([key, tex, color]) => (
                    <button
                      key={key}
                      onClick={() => setSelectedEditVec(key)}
                      className={`rounded-lg py-1.5 text-xs font-bold border transition ${
                        selectedEditVec === key
                          ? 'bg-white dark:bg-slate-800 border-indigo-500 shadow-2xs'
                          : 'border-slate-200 dark:border-slate-800 opacity-75 hover:opacity-100'
                      }`}
                      style={{ color: adaptGraphColor(color, dark) }}
                    >
                      <MathTex tex={tex} />
                    </button>
                  ))}
                </div>

                {([0, 1, 2] as const).map((cIdx) => {
                  const subTex =
                    selectedEditVec === 'b'
                      ? `b_${cIdx + 1}`
                      : `v_{${selectedEditVec.slice(1)},${cIdx + 1}}`;
                  return (
                    <ColorSlider
                      key={cIdx}
                      label={
                        <span>
                          <MathTex tex={subTex} />{' '}
                          <span className="text-slate-400">
                            (<MathTex tex={`x_${cIdx + 1}`} />)
                          </span>
                        </span>
                      }
                      value={currentEditableVec[cIdx]}
                      min={-4}
                      max={4}
                      step={0.5}
                      accentColor={currentEditAccent}
                      onChange={(val) => updateSelectedVecCoord(cIdx, val)}
                    />
                  );
                })}
              </div>
            )}

            {/* Compact Vector Coordinates Summary */}
            <div className="pt-2.5 border-t border-slate-200 dark:border-slate-800 grid grid-cols-2 gap-1.5 text-[11px] font-mono text-slate-600 dark:text-slate-400">
              <div>
                <span style={{ color: adaptGraphColor(COL_V1, dark) }} className="font-bold">
                  <MathTex tex="\mathbf{v}_1" />
                </span>{' '}
                = ({fmtNum(v1[0])}, {fmtNum(v1[1])}, {fmtNum(v1[2])})
              </div>
              <div>
                <span style={{ color: adaptGraphColor(COL_V2, dark) }} className="font-bold">
                  <MathTex tex="\mathbf{v}_2" />
                </span>{' '}
                = ({fmtNum(v2[0])}, {fmtNum(v2[1])}, {fmtNum(v2[2])})
              </div>
              {numVectors === 3 && (
                <div>
                  <span style={{ color: adaptGraphColor(COL_V3, dark) }} className="font-bold">
                    <MathTex tex="\mathbf{v}_3" />
                  </span>{' '}
                  = ({fmtNum(v3[0])}, {fmtNum(v3[1])}, {fmtNum(v3[2])})
                </div>
              )}
              <div>
                <span style={{ color: adaptGraphColor(COL_Y, dark) }} className="font-bold">
                  <MathTex tex="\mathbf{b}" />
                </span>{' '}
                = ({fmtNum(targetB[0])}, {fmtNum(targetB[1])},{' '}
                {fmtNum(targetB[2])})
              </div>
            </div>
          </div>
        </div>
        </>
        )}
      </div>
    </ModuleShell>
  );
};

export default Module1Span;
