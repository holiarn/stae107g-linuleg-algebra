import React, { useState, useEffect, useMemo } from 'react';
import {
  Vec2,
  Vec3,
  dot3,
  norm3,
  projectOntoPlane3D,
  gramSchmidt3D,
  leastSquaresLine2D,
  fmtNum,
} from '../math/linalg';
import {
  Scene3D,
  Vector3DSpec,
  Plane3DSpec,
  RightAngle3DSpec,
} from '../components/Scene3D';
import {
  Plane2D,
  Line2DSpec,
  Segment2DSpec,
  DraggableHandle2D,
} from '../components/Plane2D';
import { MathTex, MathText } from '../components/MathTex';
import { ModuleShell, ExamBridgeData } from '../components/ModuleShell';
import { ChallengeHUD, MicroChallenge } from '../components/ChallengeHUD';
import { ColorSlider } from '../components/ColorSlider';
import { LiveCalcCard, texCol } from '../components/LiveCalcCard';
import { MODULE_5_QUESTIONS } from '../data/quizzes';
import { ModuleId, QuizScore } from '../hooks/useProgress';
import {
  Layers,
  GitBranch,
  TrendingUp,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  CheckCircle2,
} from 'lucide-react';

const COL_B = '#fbbf24'; // Amber/Gold for draggable b
const COL_BHAT = '#38bdf8'; // Sky for projection b_hat
const COL_Z = '#a78bfa'; // Violet for orthogonal residual z

const PLANE_U1: Vec3 = [1, 1, 0];
const PLANE_U2: Vec3 = [-1, 1, 2];

const GS_X1: Vec3 = [2, 0.8, 0];
const GS_X2: Vec3 = [1.2, 2.2, 0.8];
const GS_X3: Vec3 = [0.4, 1.2, 2.4];

const INITIAL_LS_POINTS: Vec2[] = [
  [-3, -1.5],
  [-1, 1.5],
  [1, 0.5],
  [3, 2.5],
];

export interface Module5OrthoProps {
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

export const Module5Ortho: React.FC<Module5OrthoProps> = ({
  dark,
  completedChallenges,
  quizScore,
  onCompleteChallenge,
  onAnswerQuestion,
  onResetQuiz,
}) => {
  const [activeTab, setActiveTab] = useState<'proj' | 'gs' | 'ls'>('proj');

  const [bVec, setBVec] = useState<Vec3>([1.5, 0.5, 2.0]);
  const [showBasisInW, setShowBasisInW] = useState<boolean>(false);

  const [gsStep, setGsStep] = useState<0 | 1 | 2 | 3 | 4>(0);

  const [points, setPoints] = useState<Vec2[]>(INITIAL_LS_POINTS);
  const [snapGrid, setSnapGrid] = useState<boolean>(true);
  const [hasDraggedPoint, setHasDraggedPoint] = useState<boolean>(false);

  const proj = useMemo(
    () => projectOntoPlane3D(bVec, PLANE_U1, PLANE_U2),
    [bVec]
  );

  const gs = useMemo(() => gramSchmidt3D(GS_X1, GS_X2, GS_X3), []);

  const ls = useMemo(() => leastSquaresLine2D(points), [points]);

  // Automatic Micro-challenge detection
  useEffect(() => {
    if (proj.errorNorm < 0.05) {
      onCompleteChallenge('m5_c1');
    }
  }, [proj.errorNorm, onCompleteChallenge]);

  useEffect(() => {
    if (gsStep === 4) {
      onCompleteChallenge('m5_c2');
    }
  }, [gsStep, onCompleteChallenge]);

  useEffect(() => {
    if (hasDraggedPoint && !ls.isDegenerate && ls.sse < 0.005) {
      onCompleteChallenge('m5_c3');
    }
  }, [hasDraggedPoint, ls.isDegenerate, ls.sse, onCompleteChallenge]);

  // Tab A 3D Scene Specs with direct 3D dragging on b!
  const projVectors3D = useMemo<Vector3DSpec[]>(() => {
    const list: Vector3DSpec[] = [
      {
        to: proj.b,
        color: COL_B,
        texLabel: '\\mathbf{b}',
        dragSnap: 0.25,
        dragBounds: 3,
        onDrag: (pos) => setBVec(pos),
      },
      {
        to: proj.bHat,
        color: COL_BHAT,
        texLabel: '\\hat{\\mathbf{b}}',
      },
      {
        from: proj.bHat,
        to: proj.b,
        color: COL_Z,
        dashed: true,
        texLabel: '\\mathbf{z}',
      },
    ];

    if (showBasisInW) {
      list.push(
        {
          to: PLANE_U1,
          color: '#34d399',
          texLabel: '\\mathbf{u}_1',
          radius: 0.025,
          opacity: 0.85,
        },
        {
          to: PLANE_U2,
          color: '#06b6d4',
          texLabel: '\\mathbf{u}_2',
          radius: 0.025,
          opacity: 0.85,
        }
      );
    }

    return list;
  }, [proj, showBasisInW]);

  const projPlanes3D = useMemo<Plane3DSpec[]>(
    () => [
      {
        u: PLANE_U1,
        v: PLANE_U2,
        size: 3.3,
        color: '#38bdf8',
        opacity: 0.2,
        texLabel: 'W = \\text{Col } A',
      },
    ],
    []
  );

  const projRightAngles3D = useMemo<RightAngle3DSpec[]>(() => {
    if (proj.errorNorm < 0.08) return [];
    const inPlaneDir: Vec3 =
      norm3(proj.bHat) > 0.15
        ? [-proj.bHat[0], -proj.bHat[1], -proj.bHat[2]]
        : PLANE_U1;
    return [
      {
        vertex: proj.bHat,
        dirA: inPlaneDir,
        dirB: proj.z,
        size: 0.32,
        color: '#fbbf24',
      },
    ];
  }, [proj]);

  // Tab B 3D Scene Specs (Gram-Schmidt)
  const gsSceneData = useMemo(() => {
    const vectors: Vector3DSpec[] = [];
    const planes: Plane3DSpec[] = [];
    const rightAngles: RightAngle3DSpec[] = [];

    if (gsStep === 0) {
      vectors.push(
        { to: gs.x1, color: '#94a3b8', texLabel: '\\mathbf{x}_1' },
        { to: gs.x2, color: '#fbbf24', texLabel: '\\mathbf{x}_2' },
        { to: gs.x3, color: '#fb7185', texLabel: '\\mathbf{x}_3' }
      );
    } else if (gsStep === 1) {
      vectors.push(
        { to: gs.v1, color: '#38bdf8', texLabel: '\\mathbf{v}_1 = \\mathbf{x}_1' },
        { to: gs.x2, color: '#94a3b8', texLabel: '\\mathbf{x}_2', opacity: 0.45 },
        { to: gs.x3, color: '#94a3b8', texLabel: '\\mathbf{x}_3', opacity: 0.45 }
      );
    } else if (gsStep === 2) {
      vectors.push(
        { to: gs.v1, color: '#38bdf8', texLabel: '\\mathbf{v}_1' },
        { to: gs.x2, color: '#94a3b8', texLabel: '\\mathbf{x}_2', opacity: 0.45 },
        {
          to: gs.projX2OnV1,
          color: '#fbbf24',
          dashed: true,
          texLabel: '\\text{proj}_{\\mathbf{v}_1}\\mathbf{x}_2',
        },
        { from: gs.projX2OnV1, to: gs.x2, color: '#34d399', dashed: true },
        { to: gs.v2, color: '#34d399', texLabel: '\\mathbf{v}_2' }
      );
      rightAngles.push({
        vertex: [0, 0, 0],
        dirA: gs.v1,
        dirB: gs.v2,
        size: 0.3,
        color: '#fbbf24',
      });
    } else if (gsStep === 3) {
      planes.push({
        u: gs.v1,
        v: gs.v2,
        size: 2.8,
        color: '#38bdf8',
        opacity: 0.14,
        texLabel: '\\text{Span}\\{\\mathbf{v}_1, \\mathbf{v}_2\\}',
      });
      vectors.push(
        { to: gs.v1, color: '#38bdf8', texLabel: '\\mathbf{v}_1' },
        { to: gs.v2, color: '#34d399', texLabel: '\\mathbf{v}_2' },
        { to: gs.x3, color: '#94a3b8', texLabel: '\\mathbf{x}_3', opacity: 0.45 },
        {
          to: gs.projX3OnW12,
          color: '#fbbf24',
          dashed: true,
          texLabel: '\\text{proj}_{W_{12}}\\mathbf{x}_3',
        },
        { to: gs.v3, color: '#a78bfa', texLabel: '\\mathbf{v}_3' }
      );
      rightAngles.push(
        { vertex: [0, 0, 0], dirA: gs.v1, dirB: gs.v2, size: 0.28, color: '#fbbf24' },
        { vertex: [0, 0, 0], dirA: gs.v1, dirB: gs.v3, size: 0.28, color: '#fbbf24' },
        { vertex: [0, 0, 0], dirA: gs.v2, dirB: gs.v3, size: 0.28, color: '#fbbf24' }
      );
    } else if (gsStep === 4) {
      vectors.push(
        { to: gs.u1, color: '#38bdf8', texLabel: '\\mathbf{u}_1' },
        { to: gs.u2, color: '#34d399', texLabel: '\\mathbf{u}_2' },
        { to: gs.u3, color: '#a78bfa', texLabel: '\\mathbf{u}_3' }
      );
      rightAngles.push(
        { vertex: [0, 0, 0], dirA: gs.u1, dirB: gs.u2, size: 0.24, color: '#34d399' },
        { vertex: [0, 0, 0], dirA: gs.u1, dirB: gs.u3, size: 0.24, color: '#34d399' },
        { vertex: [0, 0, 0], dirA: gs.u2, dirB: gs.u3, size: 0.24, color: '#34d399' }
      );
    }

    return { vectors, planes, rightAngles };
  }, [gsStep, gs]);

  // Tab C 2D Least Squares Specs using DraggableHandle2D!
  const lsLines2D = useMemo<Line2DSpec[]>(() => {
    if (ls.isDegenerate) return [];
    return [
      {
        slopeIntercept: [ls.c0, ls.c1],
        color: '#38bdf8',
        width: 2.8,
        glow: ls.sse < 0.005,
      },
    ];
  }, [ls]);

  const lsSegments2D = useMemo<Segment2DSpec[]>(() => {
    if (ls.isDegenerate) return [];
    return points.map(([x, y], i) => ({
      from: [x, ls.fittedY[i]],
      to: [x, y],
      color: '#fb7185',
      dashed: true,
      width: 2,
    }));
  }, [points, ls]);

  const lsDraggableHandles = useMemo<DraggableHandle2D[]>(() => {
    return points.map((pos, idx) => ({
      id: `ls_p${idx}`,
      position: pos,
      color: '#a78bfa',
      label: `P${idx + 1}`,
      snap: snapGrid ? 0.5 : 0.05,
      onDrag: (nextPos) => {
        setHasDraggedPoint(true);
        setPoints((prev) => {
          const next = [...prev];
          next[idx] = nextPos;
          return next;
        });
      },
    }));
  }, [points, snapGrid]);

  const challenges: MicroChallenge[] = [
    {
      id: 'm5_c1',
      title: 'Lágmarkaðu ofanvarpsskekkjuna í 0',
      description:
        'Í 3D Ofanvarpi: Færðu $\\mathbf{b}$ ofan í sléttuna $W$ ($b_1 - b_2 + b_3 = 0$) svo $\\|\\mathbf{b} - \\hat{\\mathbf{b}}\\| < 0.05$.',
      hint: 'Dragðu gullna örvaroddinn $\\mathbf{b}$ niður í sléttuna eða stilltu t.d. $(b_1, b_2, b_3) = (1, 1, 0)$.',
      completed: Boolean(completedChallenges['m5_c1']),
    },
    {
      id: 'm5_c2',
      title: 'Keyrðu Gram-Schmidt í þverstaðlaðan grunn',
      description:
        'Í Gram-Schmidt: Smelltu alla leið í Skref 4 (Staðla) þar sem allir vigrar hafa lengd $1$ og $90^\\circ$ horn.',
      hint: 'Skiptu yfir í flipann „3D Gram-Schmidt“ og ýttu á „Næsta skref“ upp í Skref 4.',
      completed: Boolean(completedChallenges['m5_c2']),
    },
    {
      id: 'm5_c3',
      title: 'Nákvæm lína í minnstu fervikum',
      description:
        'Í 2D Minnstu fervikum: Dragðu punktana 4 á beina línu svo fervikasumman $\\|\\mathbf{b} - A\\hat{\\mathbf{x}}\\|^2 = 0$.',
      hint: 'Með Segulgrind (0.5) á, raðaðu $P_1..P_4$ t.d. á línuna $y = 0.5x$ eða láréttu línuna $y = 1$.',
      completed: Boolean(completedChallenges['m5_c3']),
    },
  ];

  const examBridge: ExamBridgeData = {
    theoremTitle:
      'Setningin um hornrétta liðun (6.3), Gram-Schmidt (6.4) & Eðlilegu jöfnurnar (6.5)',
    theoremStatement:
      'Ef $\\{\\mathbf{u}_1, \\dots, \\mathbf{u}_p\\}$ er þverstæður grunnur fyrir hlutrúm $W$, er hornrétt ofanvarp $\\hat{\\mathbf{b}} = \\sum_{i=1}^p \\frac{\\mathbf{b}\\cdot \\mathbf{u}_i}{\\mathbf{u}_i \\cdot \\mathbf{u}_i}\\mathbf{u}_i$ sá vigur í $W$ sem er næstur $\\mathbf{b}$. Ef $A\\mathbf{x} = \\mathbf{b}$ er ósamkvæmt, fæst lausn minnstu fervika $\\hat{\\mathbf{x}}$ með því að krefjast $A\\hat{\\mathbf{x}} = \\text{proj}_{\\text{Col } A}\\mathbf{b}$, sem jafngildir eðlilegu jöfnunum $A^T A \\hat{\\mathbf{x}} = A^T \\mathbf{b}$.',
    verificationTitle: 'Handvirk prófsannreyning á þverstæði & ofanvarpi',
    verificationSteps: [
      'Í ofanvarpsdæmum: Reiknaðu $\\mathbf{z} = \\mathbf{b} - \\hat{\\mathbf{b}}$ og sannreyndu að innfeldið við ALLA grunnvigra $W$ sé núll ($\\mathbf{z} \\cdot \\mathbf{u}_i = 0$).',
      'Í Gram-Schmidt: Sannreyndu í hverju einasta skrefi að $\\mathbf{v}_2 \\cdot \\mathbf{v}_1 = 0$ áður en þú reiknar $\\mathbf{v}_3$ — ein reiknivilla í $\\mathbf{v}_2$ smitar annars yfir í $\\mathbf{v}_3$!',
      'Í minnstu fervikum: Gakktu úr skugga um að skekkjuvigurinn $\\mathbf{e} = \\mathbf{b} - A\\hat{\\mathbf{x}}$ uppfylli $A^T \\mathbf{e} = \\mathbf{0}$.',
    ],
    verificationFormulaTex:
      '(\\mathbf{b} - \\hat{\\mathbf{b}}) \\cdot \\mathbf{u}_i = 0, \\qquad \\mathbf{u}_i \\cdot \\mathbf{u}_j = \\delta_{ij}, \\qquad A^T(\\mathbf{b} - A\\hat{\\mathbf{x}}) = \\mathbf{0}',
    examTip:
      'Formúlan $\\hat{\\mathbf{b}} = \\sum \\frac{\\mathbf{b}\\cdot \\mathbf{u}_i}{\\mathbf{u}_i \\cdot \\mathbf{u}_i}\\mathbf{u}_i$ má EINGÖNGU nota ef grunnvigrarnir $\\mathbf{u}_i$ eru innbyrðis hornréttir! Ef grunnurinn fyrir $W$ er skakkur, verður þú annaðhvort að beita Gram-Schmidt fyrst eða leysa $A^T A \\hat{\\mathbf{x}} = A^T \\mathbf{b}$.',
  };

  const gsStepInfo = [
    {
      title: '0. Upphafsgrunnur',
      formula:
        '\\mathbf{x}_1 \\cdot \\mathbf{x}_2 \\neq 0, \\quad \\mathbf{x}_1 \\cdot \\mathbf{x}_3 \\neq 0',
      desc: 'Þrír línulega óháðir en skakkir vigrar sem spanna ℝ³. Innfeldin milli þeirra eru ekki núll.',
    },
    {
      title: '1. Fyrsti stefnuvigurinn',
      formula: '\\mathbf{v}_1 = \\mathbf{x}_1',
      desc: 'Höldum fyrsta vigrinum óbreyttum sem fyrsta ásinn í hornrétta grunninum.',
    },
    {
      title: '2. Þverstæða v₂ við v₁',
      formula:
        '\\mathbf{v}_2 = \\mathbf{x}_2 - \\frac{\\mathbf{x}_2 \\cdot \\mathbf{v}_1}{\\mathbf{v}_1 \\cdot \\mathbf{v}_1}\\mathbf{v}_1',
      desc: 'Drögum ofanvarp x₂ á v₁ frá x₂. Eftir stendur v₂ sem stendur nákvæmlega 90° á v₁!',
    },
    {
      title: '3. Þverstæða v₃ við Span{v₁, v₂}',
      formula:
        '\\mathbf{v}_3 = \\mathbf{x}_3 - \\text{proj}_{\\mathbf{v}_1}\\mathbf{x}_3 - \\text{proj}_{\\mathbf{v}_2}\\mathbf{x}_3',
      desc: 'Drögum ofanvarp x₃ á báða fyrri vigrana frá x₃ — nú standa allir þrír 90° hver á annan!',
    },
    {
      title: '4. Staðla í einingarlengd',
      formula:
        '\\mathbf{u}_i = \\frac{\\mathbf{v}_i}{\\|\\mathbf{v}_i\\|} \\quad (i = 1, 2, 3)',
      desc: 'Deilum hverjum vigri með lengd sinni og fáum fullkominn þverstaðlaðan grunn!',
    },
  ][gsStep];

  return (
    <ModuleShell
      moduleId="mod5"
      moduleNumber={5}
      subtitle="Byggðu upp rúmfræðilegt innsæi fyrir hornrétt ofanvarp í ℝ³, Gram-Schmidt reikniritið og bestu nálgun með eðlilegu jöfnunum."
      connectionText={
        'Í Módúl 1 sáum við að $A\\mathbf{x} = \\mathbf{b}$ hefur enga lausn þegar $\\mathbf{b} \\notin \\text{Col } A$. Nú bætum við **lengd og $90^\\circ$ hornum** (innfeldi) við vigurrúmið og spyrjum: hver er *næsti* punktur í $W = \\text{Col } A$? Svarið er **ofanvarpið** $\\hat{\\mathbf{b}}$, og það gefur **minnstu fervika lausnina** þegar nákvæm lausn er ekki til. Gram-Schmidt smíðar svo **þverstaðlaðan grunn** (betri útgáfu af grunnunum úr Módúl 3) sem gerir ofanvörp auðreiknuð.'
      }
      coreIdeaText={
        '**Hornrétt ofanvarp** leysir eitt mikilvægasta vandamál hagnýtrar stærðfræði: Þegar vigur $\\mathbf{b}$ liggur *ekki* í hlutrúminu $W = \\text{Col } A$ (svo jafnan $A\\mathbf{x} = \\mathbf{b}$ hefur enga lausn), finnum við punktinn $\\hat{\\mathbf{b}} \\in W$ sem er **næstur** $\\mathbf{b}$ með því að láta skekkjuvigurinn $\\mathbf{z} = \\mathbf{b} - \\hat{\\mathbf{b}}$ standa $90^\\circ$ hornrétt á sléttuna $W$.'
      }
      coreFormulaTex="\mathbf{b} = \underbrace{\hat{\mathbf{b}}}_{\in W} + \underbrace{\mathbf{z}}_{\in W^\perp}, \qquad A^T A \hat{\mathbf{x}} = A^T \mathbf{b}"
      coreFormulaCaption={
        'Pýþagóras í $\\mathbb{R}^n$: $\\|\\mathbf{b}\\|^2 = \\|\\hat{\\mathbf{b}}\\|^2 + \\|\\mathbf{b} - \\hat{\\mathbf{b}}\\|^2$ vegna þess að $\\hat{\\mathbf{b}} \\perp (\\mathbf{b} - \\hat{\\mathbf{b}})$.'
      }
      challenges={challenges}
      examBridge={examBridge}
      questions={MODULE_5_QUESTIONS}
      quizScore={quizScore}
      onAnswerQuestion={onAnswerQuestion}
      onResetQuiz={onResetQuiz}
    >
      <div className="space-y-3">
        {/* Compact Sub-Tab + Contextual Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200 dark:border-slate-800">
          <div className="inline-flex flex-wrap rounded-xl bg-slate-100 dark:bg-slate-800/80 p-0.5 border border-slate-200 dark:border-slate-700">
            <button
              onClick={() => setActiveTab('proj')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                activeTab === 'proj'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>3D Ofanvarp</span>
            </button>
            <button
              onClick={() => setActiveTab('gs')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                activeTab === 'gs'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <GitBranch className="h-3.5 w-3.5" />
              <span>3D Gram-Schmidt</span>
            </button>
            <button
              onClick={() => setActiveTab('ls')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                activeTab === 'ls'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <TrendingUp className="h-3.5 w-3.5" />
              <span>2D Minnstu fervik</span>
            </button>
          </div>

          {activeTab === 'gs' && (
            <div className="flex flex-wrap items-center gap-1">
              {['0. Upphaf', '1. v₁', '2. v₂', '3. v₃', '4. Staðla'].map(
                (lbl, idx) => (
                  <button
                    key={lbl}
                    onClick={() => setGsStep(idx as 0 | 1 | 2 | 3 | 4)}
                    className={`rounded-full px-2.5 py-1 text-xs font-bold border transition ${
                      gsStep === idx
                        ? 'bg-indigo-600 text-white border-indigo-500'
                        : 'bg-slate-100 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {lbl}
                  </button>
                )
              )}
            </div>
          )}

          {activeTab === 'ls' && (
            <div className="flex items-center gap-2.5 text-xs">
              <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer select-none text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={snapGrid}
                  onChange={(e) => setSnapGrid(e.target.checked)}
                  className="rounded accent-indigo-500"
                />
                <span>Segulgrind (0.5)</span>
              </label>
              <button
                onClick={() => setPoints(INITIAL_LS_POINTS)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 py-1 font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Endurstilla</span>
              </button>
            </div>
          )}
        </div>

        {/* ==========================================
            TAB A: 3D ORTHOGONAL PROJECTION COCKPIT
           ========================================== */}
        {activeTab === 'proj' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-8 space-y-2.5">
              <ChallengeHUD challenges={challenges} />

              <Scene3D
                dark={dark}
                axisLength={3.5}
                cameraPosition={[5.6, 4.2, 5.4]}
                planes={projPlanes3D}
                vectors={projVectors3D}
                rightAngles={projRightAngles3D}
                className="h-[395px] xl:h-[455px]"
              />

              {/* Compact Metrics Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 px-3 py-2">
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Ofanvarp <MathTex tex="\hat{\mathbf{b}}" />
                  </div>
                  <div className="font-mono text-xs font-extrabold text-sky-500">
                    ({fmtNum(proj.bHat[0], 1)}, {fmtNum(proj.bHat[1], 1)},{' '}
                    {fmtNum(proj.bHat[2], 1)})
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 px-3 py-2">
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Þverþáttur <MathTex tex="\mathbf{z}" />
                  </div>
                  <div className="font-mono text-xs font-extrabold text-violet-500">
                    ({fmtNum(proj.z[0], 1)}, {fmtNum(proj.z[1], 1)},{' '}
                    {fmtNum(proj.z[2], 1)})
                  </div>
                </div>

                <div
                  className={`rounded-xl border px-3 py-2 ${
                    proj.errorNorm < 0.05
                      ? 'border-emerald-500/50 bg-emerald-500/15'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70'
                  }`}
                >
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Skekkja <MathTex tex="\|\mathbf{b} - \hat{\mathbf{b}}\|" />
                  </div>
                  <div
                    className={`font-mono text-sm font-extrabold ${
                      proj.errorNorm < 0.05
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-slate-900 dark:text-white'
                    }`}
                  >
                    {fmtNum(proj.errorNorm, 3)}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 px-3 py-2">
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Innfeldi <MathTex tex="\mathbf{z} \cdot \hat{\mathbf{b}}" />
                  </div>
                  <div className="font-mono text-sm font-extrabold text-emerald-600 dark:text-emerald-400">
                    {fmtNum(proj.dotZBHat, 3)} (= 0)
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-3.5 space-y-3.5 max-h-[620px] overflow-y-auto">
              <LiveCalcCard
                caption={
                  <>
                    Ofanvarp á <MathTex tex="W = \text{Span}\{\mathbf{u}_1, \mathbf{u}_2\}" /> með hornréttum
                    grunni <MathTex tex="\mathbf{u}_1 \perp \mathbf{u}_2" />:
                  </>
                }
                lines={[
                  `\\hat{\\mathbf{b}} = \\frac{\\mathbf{b}\\cdot\\mathbf{u}_1}{\\mathbf{u}_1\\cdot\\mathbf{u}_1}\\mathbf{u}_1 + \\frac{\\mathbf{b}\\cdot\\mathbf{u}_2}{\\mathbf{u}_2\\cdot\\mathbf{u}_2}\\mathbf{u}_2`,
                  `= \\frac{${fmtNum(dot3(bVec, PLANE_U1))}}{${fmtNum(
                    dot3(PLANE_U1, PLANE_U1)
                  )}}${texCol(PLANE_U1)} + \\frac{${fmtNum(dot3(bVec, PLANE_U2))}}{${fmtNum(
                    dot3(PLANE_U2, PLANE_U2)
                  )}}${texCol(PLANE_U2)}`,
                  `= ${texCol(proj.bHat)},\\quad \\mathbf{z} = \\mathbf{b} - \\hat{\\mathbf{b}} = ${texCol(proj.z)}`,
                ]}
                footer={
                  <span className="text-slate-600 dark:text-slate-300">
                    <MathTex tex={`\\mathbf{z}\\cdot\\mathbf{u}_1 = ${fmtNum(dot3(proj.z, PLANE_U1), 3)},\\; \\mathbf{z}\\cdot\\mathbf{u}_2 = ${fmtNum(dot3(proj.z, PLANE_U2), 3)}`} />{' '}
                    → <MathTex tex="\mathbf{z} \perp W" />. Fjarlægð:{' '}
                    <MathTex tex={`\\|\\mathbf{z}\\| = ${fmtNum(proj.errorNorm, 3)}`} />
                  </span>
                }
              />

              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  Markvigur <MathTex tex="\mathbf{b} = (b_1, b_2, b_3)" />
                </span>
                <button
                  onClick={() => setBVec([1.5, 0.5, 2.0])}
                  className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  Endurstilla
                </button>
              </div>

              {([0, 1, 2] as const).map((idx) => (
                <ColorSlider
                  key={idx}
                  label={<MathTex tex={`b_${idx + 1}`} />}
                  value={bVec[idx]}
                  min={-3}
                  max={3}
                  step={0.1}
                  accentColor={COL_B}
                  onChange={(val) =>
                    setBVec((prev) => {
                      const next: Vec3 = [...prev];
                      next[idx] = val;
                      return next;
                    })
                  }
                />
              ))}

              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2.5 text-xs">
                <p className="text-slate-600 dark:text-slate-400">
                  <MathText
                    text={
                      'Sléttan $W = \\text{Span}\\{(1,1,0), (-1,1,2)\\}$ hefur jöfnuna $b_1 - b_2 + b_3 = 0$.'
                    }
                  />
                </p>

                <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer select-none text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={showBasisInW}
                    onChange={(e) => setShowBasisInW(e.target.checked)}
                    className="rounded accent-indigo-500"
                  />
                  <span>
                    Sýna grunnvigra <MathTex tex="\mathbf{u}_1, \mathbf{u}_2 \in W" />
                  </span>
                </label>

                {proj.errorNorm < 0.05 && (
                  <div className="rounded-lg bg-emerald-500/15 border border-emerald-500/40 p-2.5 text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                    <span>
                      <strong>
                        <MathTex tex="\mathbf{b} \in W" />!
                      </strong>{' '}
                      Nú hefur <MathTex tex="A\mathbf{x} = \mathbf{b}" /> nákvæma lausn.
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ==========================================
            TAB B: 3D GRAM-SCHMIDT COCKPIT
           ========================================== */}
        {activeTab === 'gs' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-8 space-y-2.5">
              <ChallengeHUD challenges={challenges} />

              <Scene3D
                dark={dark}
                axisLength={3.2}
                cameraPosition={[5.2, 3.8, 5.2]}
                planes={gsSceneData.planes}
                vectors={gsSceneData.vectors}
                rightAngles={gsSceneData.rightAngles}
                className="h-[395px] xl:h-[455px]"
              />

              <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 px-3.5 py-2">
                <button
                  disabled={gsStep === 0}
                  onClick={() =>
                    setGsStep((s) => Math.max(0, s - 1) as 0 | 1 | 2 | 3 | 4)
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  <span>Fyrra skref</span>
                </button>

                <span className="text-xs font-mono font-bold text-slate-600 dark:text-slate-300">
                  Skref {gsStep} af 4
                </span>

                <button
                  disabled={gsStep === 4}
                  onClick={() =>
                    setGsStep((s) => Math.min(4, s + 1) as 0 | 1 | 2 | 3 | 4)
                  }
                  className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-bold text-white disabled:opacity-40 hover:bg-indigo-500"
                >
                  <span>Næsta skref</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-3.5 space-y-3.5 max-h-[620px] overflow-y-auto">
              <div className="space-y-2">
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  {gsStepInfo.title}
                </h3>
                <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                  {gsStepInfo.desc}
                </p>
                <div className="rounded-lg bg-white dark:bg-slate-900 p-2.5 border border-slate-200 dark:border-slate-800 text-center text-xs overflow-x-auto">
                  <MathTex tex={gsStepInfo.formula} block />
                </div>
              </div>

              <div className="pt-2.5 border-t border-slate-200 dark:border-slate-800 space-y-2 text-xs">
                <h4 className="font-bold text-slate-600 dark:text-slate-300">
                  Mælaborð innfelda & lengda:
                </h4>

                {gsStep === 0 && (
                  <div className="space-y-1 font-mono text-amber-600 dark:text-amber-400">
                    <div>x₁ · x₂ = {fmtNum(dot3(gs.x1, gs.x2), 2)} (ekki 0)</div>
                    <div>x₁ · x₃ = {fmtNum(dot3(gs.x1, gs.x3), 2)} (ekki 0)</div>
                    <div>x₂ · x₃ = {fmtNum(dot3(gs.x2, gs.x3), 2)} (ekki 0)</div>
                  </div>
                )}

                {gsStep >= 1 && gsStep <= 3 && (
                  <div className="space-y-1 font-mono text-slate-700 dark:text-slate-300">
                    <div>‖v₁‖ = {fmtNum(norm3(gs.v1), 2)}</div>
                    {gsStep >= 2 && (
                      <div className="text-emerald-600 dark:text-emerald-400 font-bold">
                        v₁ · v₂ = 0 ✓ (‖v₂‖ = {fmtNum(norm3(gs.v2), 2)})
                      </div>
                    )}
                    {gsStep >= 3 && (
                      <div className="text-emerald-600 dark:text-emerald-400 font-bold">
                        v₁ · v₃ = 0, v₂ · v₃ = 0 ✓ (‖v₃‖ = {fmtNum(norm3(gs.v3), 2)})
                      </div>
                    )}
                  </div>
                )}

                {gsStep === 4 && (
                  <div className="space-y-1 font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                    <div>uᵢ · uⱼ = 0 fyrir öll i ≠ j ✓</div>
                    <div>‖u₁‖ = ‖u₂‖ = ‖u₃‖ = 1 ✓</div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ==========================================
            TAB C: 2D LEAST SQUARES COCKPIT
           ========================================== */}
        {activeTab === 'ls' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-8 space-y-2.5">
              <ChallengeHUD challenges={challenges} />

              <Plane2D
                range={5}
                dark={dark}
                lines={lsLines2D}
                segments={lsSegments2D}
                draggableHandles={lsDraggableHandles}
                helperHint="Dragðu punktana P1–P4 með músinni · Shift fyrir fínstillingu"
                className="h-[395px] xl:h-[455px]"
              />

              {/* Compact Metrics Strip */}
              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 px-3 py-2">
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Besta lína
                  </div>
                  <div className="text-xs font-extrabold text-sky-600 dark:text-sky-400 mt-0.5">
                    <MathTex
                      tex={`\\hat{y} = ${fmtNum(ls.c0, 2)} ${
                        ls.c1 >= 0
                          ? `+ ${fmtNum(ls.c1, 2)}x`
                          : `- ${fmtNum(Math.abs(ls.c1), 2)}x`
                      }`}
                    />
                  </div>
                </div>

                <div
                  className={`rounded-xl border px-3 py-2 ${
                    ls.sse < 0.005 && !ls.isDegenerate
                      ? 'border-emerald-500/50 bg-emerald-500/15'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70'
                  }`}
                >
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Fervikasumma <MathTex tex="\|\mathbf{b} - A\hat{\mathbf{x}}\|^2" />
                  </div>
                  <div
                    className={`font-mono text-sm font-extrabold ${
                      ls.sse < 0.005 && !ls.isDegenerate
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-500'
                    }`}
                  >
                    {fmtNum(ls.sse, 3)}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 px-3 py-2">
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Skekkjulengd <MathTex tex="\|\mathbf{e}\|" />
                  </div>
                  <div className="font-mono text-sm font-extrabold text-slate-900 dark:text-white">
                    {fmtNum(ls.errorNorm, 3)}
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-3.5 space-y-3.5 max-h-[620px] overflow-y-auto">
              <div className="space-y-2">
                <span className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                  Eðlilegu jöfnurnar: <MathTex tex="A^T A \hat{\mathbf{x}} = A^T \mathbf{b}" />
                </span>

                <div className="rounded-lg bg-white dark:bg-slate-900 p-2.5 border border-slate-200 dark:border-slate-800 text-xs overflow-x-auto">
                  <MathTex
                    tex={`\\underbrace{\\begin{bmatrix} ${fmtNum(
                      ls.ATA[0][0],
                      1
                    )} & ${fmtNum(ls.ATA[0][1], 2)} \\\\ ${fmtNum(
                      ls.ATA[1][0],
                      2
                    )} & ${fmtNum(ls.ATA[1][1], 2)} \\end{bmatrix}}_{A^T A} \\begin{bmatrix} c_0 \\\\ c_1 \\end{bmatrix} = \\underbrace{\\begin{bmatrix} ${fmtNum(
                      ls.ATb[0],
                      2
                    )} \\\\ ${fmtNum(ls.ATb[1], 2)} \\end{bmatrix}}_{A^T \\mathbf{b}}`}
                    block
                  />
                </div>
              </div>

              <div className="space-y-1.5 text-xs">
                <span className="block font-bold text-slate-600 dark:text-slate-300">
                  Hnit gagnapunkta:
                </span>
                <div className="grid grid-cols-2 gap-1.5 font-mono text-[11px] text-slate-600 dark:text-slate-400">
                  {points.map((pt, i) => (
                    <div
                      key={i}
                      className="rounded-lg bg-white dark:bg-slate-900 px-2.5 py-1.5 border border-slate-200 dark:border-slate-800"
                    >
                      <strong className="text-violet-500">P{i + 1}</strong>: (
                      {fmtNum(pt[0], 1)}, {fmtNum(pt[1], 1)})
                    </div>
                  ))}
                </div>
              </div>

              {ls.sse < 0.005 && !ls.isDegenerate && (
                <div className="rounded-lg bg-emerald-500/15 border border-emerald-500/40 p-2.5 text-xs text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                  <span>
                    <strong>Fullkomin bein lína!</strong> Nú liggur <MathTex tex="\mathbf{b}" /> í{' '}
                    <MathTex tex="\text{Col } A" />.
                  </span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </ModuleShell>
  );
};

export default Module5Ortho;
