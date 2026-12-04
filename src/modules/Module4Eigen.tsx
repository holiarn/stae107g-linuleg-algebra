import React, { useState, useEffect, useMemo } from 'react';
import {
  Mat2,
  Vec3,
  eigen2x2,
  probeEigenDirection2D,
  gramSchmidt3D,
  fmtNum,
  cleanZero,
} from '../math/linalg';
import {
  Plane2D,
  Vector2DSpec,
  Line2DSpec,
  DraggableHandle2D,
} from '../components/Plane2D';
import {
  Scene3D,
  Vector3DSpec,
  Plane3DSpec,
  Line3DSpec,
  RightAngle3DSpec,
} from '../components/Scene3D';
import { MathTex, MathText } from '../components/MathTex';
import { ModuleShell, ExamBridgeData } from '../components/ModuleShell';
import { ChallengeHUD, MicroChallenge } from '../components/ChallengeHUD';
import { ColorSlider } from '../components/ColorSlider';
import { LiveCalcCard, texCol, texMat } from '../components/LiveCalcCard';
import { DiagonalizationVisualizer } from './visualizers/DiagonalizationVisualizer';
import { MODULE_4_QUESTIONS } from '../data/quizzes';
import { ModuleId, QuizScore } from '../hooks/useProgress';
import {
  Compass,
  Box,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Layers,
} from 'lucide-react';

const COL_X = '#38bdf8'; // Sky for input unit vector x
const COL_AX = '#fbbf24'; // Amber for A*x
const COL_ALIGN = '#34d399'; // Emerald when collinear

interface Preset2D {
  id: string;
  label: string;
  tooltip: string;
  matrix: Mat2;
}

const PRESETS_2D: Preset2D[] = [
  {
    id: 'two_real',
    label: 'Tvö rauneigingildi',
    tooltip: '[[3, 1], [0, 2]] · λ₁ = 3, λ₂ = 2 (Hornalínugeranlegt)',
    matrix: [
      [3, 1],
      [0, 2],
    ],
  },
  {
    id: 'reflection',
    label: 'Speglun (y = x)',
    tooltip: '[[0, 1], [1, 0]] · Samhverft fylki (90° eiginlínur)',
    matrix: [
      [0, 1],
      [1, 0],
    ],
  },
  {
    id: 'shear',
    label: 'Skekking',
    tooltip: '[[1, 2], [0, 1]] · Aðeins 1 eiginlína (ekki hornalínugeranlegt)',
    matrix: [
      [1, 2],
      [0, 1],
    ],
  },
  {
    id: 'rotation',
    label: 'Snúningur 90°',
    tooltip: '[[0, -1], [1, 0]] · Tvinneigingildi λ = ±i',
    matrix: [
      [0, -1],
      [1, 0],
    ],
  },
];

const SPECTRAL_V1: Vec3 = [1, 0, 1];
const SPECTRAL_V2: Vec3 = [0, 1, 1];
const SPECTRAL_V3: Vec3 = [1, 1, -1];

function formatCharPolyTex(tr: number, d: number): string {
  const cTr = cleanZero(tr);
  const cDet = cleanZero(d);

  let middle = '';
  if (cTr > 0) {
    middle = cTr === 1 ? ' - \\lambda' : ` - ${fmtNum(cTr)}\\lambda`;
  } else if (cTr < 0) {
    const absTr = Math.abs(cTr);
    middle = absTr === 1 ? ' + \\lambda' : ` + ${fmtNum(absTr)}\\lambda`;
  }

  let constant = '';
  if (cDet > 0) {
    constant = ` + ${fmtNum(cDet)}`;
  } else if (cDet < 0) {
    constant = ` - ${fmtNum(Math.abs(cDet))}`;
  }

  return `\\det(A - \\lambda I) = \\lambda^2${middle}${constant} = 0`;
}

export interface Module4EigenProps {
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

export const Module4Eigen: React.FC<Module4EigenProps> = ({
  dark,
  completedChallenges,
  quizScore,
  onCompleteChallenge,
  onAnswerQuestion,
  onResetQuiz,
}) => {
  const [activeTab, setActiveTab] = useState<'2d' | '3d' | 'diag'>('2d');

  const [matrix, setMatrix] = useState<Mat2>(PRESETS_2D[0].matrix);
  const [activePresetId, setActivePresetId] = useState<string>('two_real');
  const [thetaDeg, setThetaDeg] = useState<number>(55);
  const [hasMovedSlider, setHasMovedSlider] = useState<boolean>(false);
  const [sweptOnComplex, setSweptOnComplex] = useState<boolean>(false);
  const [showAllEigenLines, setShowAllEigenLines] = useState<boolean>(false);

  const [showOrthonormalBasis, setShowOrthonormalBasis] = useState<boolean>(false);

  const eigenInfo = useMemo(() => eigen2x2(matrix), [matrix]);
  const probe = useMemo(
    () => probeEigenDirection2D(matrix, thetaDeg, 3.5),
    [matrix, thetaDeg]
  );

  // Auto-check Micro-challenges
  useEffect(() => {
    if (hasMovedSlider && probe.isAligned && eigenInfo.kind !== 'repeated_isotropic') {
      onCompleteChallenge('m4_c1');
    }
  }, [hasMovedSlider, probe.isAligned, eigenInfo.kind, onCompleteChallenge]);

  useEffect(() => {
    const isShearMatrix =
      eigenInfo.kind === 'repeated_defective' &&
      Math.abs(matrix[0][0] - 1) < 1e-6 &&
      Math.abs(matrix[0][1] - 2) < 1e-6 &&
      Math.abs(matrix[1][0]) < 1e-6 &&
      Math.abs(matrix[1][1] - 1) < 1e-6;
    if (isShearMatrix && (probe.isAligned || showAllEigenLines || hasMovedSlider)) {
      onCompleteChallenge('m4_c2');
    }
  }, [eigenInfo.kind, matrix, probe.isAligned, showAllEigenLines, hasMovedSlider, onCompleteChallenge]);

  useEffect(() => {
    if (eigenInfo.kind === 'complex' && sweptOnComplex) {
      onCompleteChallenge('m4_c3');
    }
  }, [eigenInfo.kind, sweptOnComplex, onCompleteChallenge]);

  /** "+ 3" / "- 3" for building polynomial terms. */
  const signedTex = (v: number) => (v < 0 ? `- ${fmtNum(-v)}` : `+ ${fmtNum(v)}`);
  const [ev1, ev2] = eigenInfo.eigenvalues;
  const eigenRootsTex =
    Math.abs(ev1.im) > 1e-9
      ? `\\lambda = ${fmtNum(ev1.re)} \\pm ${fmtNum(Math.abs(ev1.im))}i`
      : Math.abs(ev1.re - ev2.re) < 1e-9
      ? `\\lambda = ${fmtNum(ev1.re)}\\ (\\text{tvöfalt})`
      : `\\lambda_1 = ${fmtNum(ev1.re)},\\ \\lambda_2 = ${fmtNum(ev2.re)}`;

  const handleSelectPreset = (p: Preset2D) => {
    setMatrix([
      [p.matrix[0][0], p.matrix[0][1]],
      [p.matrix[1][0], p.matrix[1][1]],
    ]);
    setActivePresetId(p.id);
    if (p.id === 'shear') {
      setThetaDeg(40);
    } else if (p.id === 'rotation') {
      setSweptOnComplex(false);
    }
  };

  const handleCellChange = (r: 0 | 1, c: 0 | 1, val: number) => {
    setActivePresetId('custom');
    setMatrix((prev) => {
      const next: Mat2 = [
        [prev[0][0], prev[0][1]],
        [prev[1][0], prev[1][1]],
      ];
      next[r][c] = val;
      return next;
    });
  };

  const handleThetaChange = (val: number) => {
    setThetaDeg(val);
    setHasMovedSlider(true);
    if (eigenInfo.kind === 'complex') {
      setSweptOnComplex(true);
    }
  };

  const lines2D = useMemo<Line2DSpec[]>(() => {
    const out: Line2DSpec[] = [];

    if (showAllEigenLines) {
      eigenInfo.realEigenvectors.forEach((ev, idx) => {
        out.push({
          dir: ev.vector,
          color: idx === 0 ? 'rgba(52, 211, 153, 0.45)' : 'rgba(56, 189, 248, 0.45)',
          dashed: true,
          width: 1.8,
          label: `λ = ${fmtNum(ev.lambda)}`,
        });
      });
    }

    if (probe.isAligned) {
      out.push({
        dir: probe.x,
        color: COL_ALIGN,
        width: 3,
        glow: true,
        label: `Eiginlína (λ ≈ ${fmtNum(probe.lambdaApprox, 2)})`,
      });
    }

    return out;
  }, [showAllEigenLines, eigenInfo, probe]);

  const vectors2D = useMemo<Vector2DSpec[]>(
    () => [
      {
        to: probe.Ax,
        color: probe.isAligned ? COL_ALIGN : COL_AX,
        label: `Ax`,
        width: 3.2,
        glow: probe.isAligned,
      },
      {
        to: probe.x,
        color: COL_X,
        label: `x (${thetaDeg}°)`,
        width: 2.8,
      },
    ],
    [probe, thetaDeg]
  );

  // Direct 2D dragging of unit vector x around the unit circle!
  const draggableHandles2D = useMemo<DraggableHandle2D[]>(
    () => [
      {
        id: 'eigen_x',
        position: probe.x,
        color: COL_X,
        constrainRadius: 1,
        onDrag: ([nx, ny]) => {
          let deg = (Math.atan2(ny, nx) * 180) / Math.PI;
          if (deg < 0) deg += 360;
          handleThetaChange(Math.round(deg) % 360);
        },
      },
    ],
    [probe.x, eigenInfo.kind]
  );

  // 3D Spectral Theorem Calculations
  const spectralGS = useMemo(
    () => gramSchmidt3D(SPECTRAL_V1, SPECTRAL_V2, SPECTRAL_V3),
    []
  );

  const spectralVectors3D = useMemo<Vector3DSpec[]>(() => {
    if (showOrthonormalBasis) {
      return [
        { to: spectralGS.u1, color: '#34d399', texLabel: '\\mathbf{u}_1 \\in E_3' },
        { to: spectralGS.u2, color: '#38bdf8', texLabel: '\\mathbf{u}_2 \\in E_3' },
        { to: spectralGS.u3, color: '#fb7185', texLabel: '\\mathbf{u}_3 \\in E_{-3}' },
      ];
    }
    return [
      { to: SPECTRAL_V1, color: '#34d399', texLabel: '\\mathbf{v}_1 = (1,0,1)' },
      { to: SPECTRAL_V2, color: '#38bdf8', texLabel: '\\mathbf{v}_2 = (0,1,1)' },
      { to: SPECTRAL_V3, color: '#fb7185', texLabel: '\\mathbf{v}_3 = (1,1,-1)' },
    ];
  }, [showOrthonormalBasis, spectralGS]);

  const spectralPlanes3D = useMemo<Plane3DSpec[]>(
    () => [
      {
        u: SPECTRAL_V1,
        v: SPECTRAL_V2,
        size: 2.4,
        color: '#34d399',
        opacity: 0.22,
        texLabel: 'E_3 = \\text{Nul}(A - 3I)',
      },
    ],
    []
  );

  const spectralLines3D = useMemo<Line3DSpec[]>(
    () => [
      {
        dir: SPECTRAL_V3,
        span: 2.8,
        color: '#fb7185',
        dashed: true,
        texLabel: 'E_{-3} = \\text{Nul}(A + 3I)',
      },
    ],
    []
  );

  const spectralRightAngles3D = useMemo<RightAngle3DSpec[]>(() => {
    const base1 = showOrthonormalBasis ? spectralGS.u1 : SPECTRAL_V1;
    const base2 = showOrthonormalBasis ? spectralGS.u2 : SPECTRAL_V2;
    const normal = showOrthonormalBasis ? spectralGS.u3 : SPECTRAL_V3;

    const markers: RightAngle3DSpec[] = [
      { vertex: [0, 0, 0], dirA: base1, dirB: normal, size: 0.28, color: '#fbbf24' },
      { vertex: [0, 0, 0], dirA: base2, dirB: normal, size: 0.28, color: '#fbbf24' },
    ];
    if (showOrthonormalBasis) {
      markers.push({
        vertex: [0, 0, 0],
        dirA: spectralGS.u1,
        dirB: spectralGS.u2,
        size: 0.28,
        color: '#34d399',
      });
    }
    return markers;
  }, [showOrthonormalBasis, spectralGS]);

  const challenges: MicroChallenge[] = [
    {
      id: 'm4_c1',
      title: 'Finndu eiginstefnu í ℝ²',
      description:
        'Snúðu $\\mathbf{x}$ (dragðu örvaroddinn á einingarhringnum) þangað til $A\\mathbf{x}$ lendir á sömu línu.',
      hint: 'Fyrir fyrstu forstillinguna liggja eiginstefnurnar við $\\theta = 0^\\circ, 135^\\circ, 180^\\circ$ og $315^\\circ$.',
      completed: Boolean(completedChallenges['m4_c1']),
    },
    {
      id: 'm4_c2',
      title: 'Skekking (ekki hornalínugeranlegt)',
      description:
        'Veldu „Skekking“ og snúðu $\\mathbf{x}$ til að staðfesta að fylkið hefur aðeins eina eiginlínu.',
      hint: 'Smelltu á pilluna „Skekking“ efst og dragðu $\\mathbf{x}$ að $x$-ásnum ($\\theta = 0^\\circ$ eða $180^\\circ$).',
      completed: Boolean(completedChallenges['m4_c2']),
    },
    {
      id: 'm4_c3',
      title: 'Tvinneigingildi í snúningi',
      description:
        'Veldu „Snúningur $90^\\circ$“ og dragðu $\\mathbf{x}$ hringinn til að sjá að engin raun-eiginstefna finnst.',
      hint: 'Smelltu á „Snúningur 90°“ og dragðu $\\mathbf{x}$ — $A\\mathbf{x}$ er ávallt $90^\\circ$ á undan $\\mathbf{x}$!',
      completed: Boolean(completedChallenges['m4_c3']),
    },
  ];

  const examBridge: ExamBridgeData = {
    theoremTitle:
      'Hornalínugeringarsetningin (Kafli 5.3) & Rófsetningin (Kafli 7.1)',
    theoremStatement:
      'Fylki $A$ af stærð $n \\times n$ er hornalínugeranlegt ($A = PDP^{-1}$) þá og því aðeins að eiginvigrar þess myndi grunn fyrir $\\mathbb{R}^n$ (rúmfræðileg margfeldni $=$ algebruleg margfeldni fyrir sérhvert $\\lambda$). Ef $A^T = A$ (samhverft), tryggir Rófsetningin að öll eigingildi séu rauntölur, eiginrúm ólíkra eigingilda séu hornrétt og hægt sé að þverhornalínugera $A = PDP^T$ með Gram-Schmidt innan hvers eiginrúms.',
    verificationTitle: 'Handvirk 10-sekúndna prófsannreyning',
    verificationSteps: [
      'Eftir að þú finnur eiginvigur $\\mathbf{v}$ fyrir $\\lambda$, margfaldaðu ALLTAF $A\\mathbf{v}$ og staðfestu að útkoman sé nákvæmlega $\\lambda \\mathbf{v}$ (og að $\\mathbf{v} \\neq \\mathbf{0}$).',
      'Athugaðu spor og ákveðu: $\\text{tr}(A) = \\lambda_1 + \\dots + \\lambda_n$ og $\\det(A) = \\lambda_1 \\cdots \\lambda_n$.',
      'Fyrir þverhornalínugeringu $A = PDP^T$: athugaðu að dálkar $P$ hafi innfeldi $0$ hver við annan ($\\mathbf{u}_i \\cdot \\mathbf{u}_j = 0$) og lengd $1$ ($\\|\\mathbf{u}_i\\| = 1$).',
    ],
    verificationFormulaTex:
      'A\\mathbf{v} = \\lambda \\mathbf{v}, \\qquad AP = PD, \\qquad P^T P = I \\;\\;(\\text{ef } A^T = A)',
    examTip:
      'Ruglaðu aldrei saman „andhverfanlegt“ ($\\lambda = 0$ er EKKI eigingildi) og „hornalínugeranlegt“ (nóg af línulega óháðum eiginvigrum). Fylki með $\\lambda = 0$ getur vel verið hornalínugeranlegt!',
  };

  return (
    <ModuleShell
      moduleId="mod4"
      moduleNumber={4}
      subtitle="Sjáðu hvernig eiginvigrar halda stefnu sinni undir línulegri vörpun í 2D og hvers vegna eiginrúm samhverfra fylkja standa 90° hornrétt hvort á annað í 3D."
      connectionText={
        'Hér sameinast Módúlar 2 og 3. Ákveðan úr Módúl 2 gefur okkur **kennijöfnuna** $\\det(A - \\lambda I) = 0$, sem finnur eigingildin $\\lambda$ — einmitt þau gildi sem láta $A - \\lambda I$ kremja rúmið saman svo að $\\text{Nul}(A - \\lambda I)$ inniheldur eiginvigrana. Grunnskiptin úr Módúl 3 leyfa okkur svo að skipta yfir í **eigingrunn**: $A = PDP^{-1}$, þar sem $A$ verður einfalt hornalínufylki $D$ og veldi eins og $A^k = PD^kP^{-1}$ verða auðreiknuð.'
      }
      coreIdeaText={
        'Flestir vigrar skipta bæði um lengd og stefnu þegar fylki $A$ verkar á þá. **Eiginvigur** $\\mathbf{v} \\neq \\mathbf{0}$ er sérstakur vigur sem heldur eigin línu sinni — fylkið teygir hann aðeins (eða snýr honum við) um fastann $\\lambda$, sem nefnist **eigingildi**. Ef við finnum $n$ línulega óháða eiginvigra í $\\mathbb{R}^n$, verður fylkið einfalt hornalínufylki $D$ í eiginvigragrunninum ($A = PDP^{-1}$).'
      }
      coreFormulaTex={
        'A\\mathbf{v} = \\lambda\\mathbf{v} \\;(\\mathbf{v} \\neq \\mathbf{0}) \\quad\\Longleftrightarrow\\quad \\det(A - \\lambda I) = 0'
      }
      coreFormulaCaption={
        'Fyrir samhverf fylki ($A^T = A$) gildir Rófsetningin: $A = PDP^T$ með þverstöðluðum eiginvigrum.'
      }
      challenges={challenges}
      examBridge={examBridge}
      questions={MODULE_4_QUESTIONS}
      quizScore={quizScore}
      onAnswerQuestion={onAnswerQuestion}
      onResetQuiz={onResetQuiz}
    >
      <div className="space-y-3">
        {/* Compact Sub-Tab + Preset Pill Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200 dark:border-slate-800">
          <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800/80 p-0.5 border border-slate-200 dark:border-slate-700">
            <button
              onClick={() => setActiveTab('2d')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                activeTab === '2d'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Compass className="h-3.5 w-3.5" />
              <span>2D Eiginvigur-leitari</span>
            </button>
            <button
              onClick={() => setActiveTab('3d')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                activeTab === '3d'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Box className="h-3.5 w-3.5" />
              <span>3D Rófsetningin (F23)</span>
            </button>
            <button
              onClick={() => setActiveTab('diag')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                activeTab === 'diag'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>A = PDP⁻¹ í 3 skrefum</span>
            </button>
          </div>

          {activeTab === '2d' && (
            <div className="flex flex-wrap items-center gap-1.5">
              {PRESETS_2D.map((p) => (
                <button
                  key={p.id}
                  onClick={() => handleSelectPreset(p)}
                  title={p.tooltip}
                  className={`rounded-full px-2.5 py-1 text-xs font-bold border transition ${
                    activePresetId === p.id
                      ? 'bg-indigo-600 text-white border-indigo-500'
                      : 'bg-slate-100 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-indigo-400'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {activeTab === 'diag' ? (
          <DiagonalizationVisualizer dark={dark} />
        ) : activeTab === '2d' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* LEFT: ChallengeHUD + 2D Canvas + Compact Metrics Strip */}
            <div className="lg:col-span-8 space-y-2.5">
              <ChallengeHUD challenges={challenges} />

              <Plane2D
                range={4.5}
                dark={dark}
                showUnitCircle
                transformedUnitCircle={matrix}
                lines={lines2D}
                vectors={vectors2D}
                draggableHandles={draggableHandles2D}
                helperHint="Dragðu vigurinn x hringinn á einingarhringnum til að finna eiginstefnur"
                className="h-[395px] xl:h-[455px]"
              />

              {/* Compact Live Metrics Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div
                  className={`rounded-xl border px-3 py-2 ${
                    probe.isAligned
                      ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70'
                  }`}
                >
                  <div className="text-[11px] font-semibold opacity-80">
                    Horn <MathTex tex="(\mathbf{x}, A\mathbf{x})" />
                  </div>
                  <div className="font-mono text-xs font-extrabold mt-0.5">
                    {probe.isAligned
                      ? `✓ Eiginlína (λ≈${fmtNum(probe.lambdaApprox, 2)})`
                      : `${fmtNum(probe.angleDiffDeg, 1)}°`}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 px-3 py-2">
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Eigingildi
                  </div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white mt-0.5">
                    {eigenInfo.kind === 'complex' ? (
                      <MathTex
                        tex={`${
                          Math.abs(eigenInfo.eigenvalues[0].re) < 1e-6
                            ? ''
                            : fmtNum(eigenInfo.eigenvalues[0].re) + ' '
                        }\\pm ${
                          Math.abs(eigenInfo.eigenvalues[0].im - 1) < 1e-6
                            ? ''
                            : fmtNum(Math.abs(eigenInfo.eigenvalues[0].im))
                        }i`}
                      />
                    ) : (
                      <MathTex
                        tex={`${fmtNum(eigenInfo.eigenvalues[0].re)},\\; ${fmtNum(
                          eigenInfo.eigenvalues[1].re
                        )}`}
                      />
                    )}
                  </div>
                </div>

                <div
                  className={`rounded-xl border px-3 py-2 ${
                    eigenInfo.isRealDiagonalizable
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                      : 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300'
                  }`}
                >
                  <div className="text-[11px] font-semibold opacity-80">
                    <MathTex tex="A = PDP^{-1}" /> yfir <MathTex tex="\mathbb{R}" />
                  </div>
                  <div className="text-xs font-extrabold mt-0.5">
                    {eigenInfo.isRealDiagonalizable ? 'Já ✓' : 'Nei ✗'}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 px-3 py-2 flex items-center">
                  <label className="inline-flex items-center gap-1.5 text-[11px] font-bold cursor-pointer select-none text-slate-700 dark:text-slate-200">
                    <input
                      type="checkbox"
                      checked={showAllEigenLines}
                      onChange={(e) => setShowAllEigenLines(e.target.checked)}
                      className="rounded accent-indigo-500"
                    />
                    <span>Sýna eiginlínur</span>
                  </label>
                </div>
              </div>
            </div>

            {/* RIGHT: Compact Sliders & Algebraic Analysis */}
            <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-3.5 space-y-3.5 max-h-[620px] overflow-y-auto">
              <LiveCalcCard
                caption={
                  <>
                    Berum saman <MathTex tex="A\mathbf{x}" /> og <MathTex tex="\lambda\mathbf{x}" /> fyrir
                    núverandi stefnu <MathTex tex="\theta" />:
                  </>
                }
                lines={[
                  `A\\mathbf{x} = ${texMat(matrix)}${texCol(probe.x)} = ${texCol(probe.Ax)}`,
                  `\\lambda\\mathbf{x} \\approx ${fmtNum(probe.lambdaApprox)}${texCol(probe.x)} = ${texCol([
                    probe.lambdaApprox * probe.x[0],
                    probe.lambdaApprox * probe.x[1],
                  ])}`,
                  `\\lambda^2 ${signedTex(-eigenInfo.trace)}\\lambda ${signedTex(
                    eigenInfo.det
                  )} = 0 \\;\\Rightarrow\\; ${eigenRootsTex}`,
                ]}
                footer={
                  probe.isAligned ? (
                    <span className="text-emerald-700 dark:text-emerald-300">
                      ✓ <MathTex tex="A\mathbf{x} = \lambda\mathbf{x}" /> — <MathTex tex="\mathbf{x}" /> er
                      eiginvigur með <MathTex tex={`\\lambda \\approx ${fmtNum(probe.lambdaApprox)}`} />!
                    </span>
                  ) : (
                    <span className="text-slate-600 dark:text-slate-300">
                      <MathTex tex="A\mathbf{x} \neq \lambda\mathbf{x}" />: hornið milli þeirra er{' '}
                      {fmtNum(probe.angleDiffDeg, 1)}° — snúðu <MathTex tex="\theta" /> þar til það verður 0°.
                    </span>
                  )
                }
              />

              <ColorSlider
                label={
                  <span>
                    Horn <MathTex tex="\theta" /> vigursins <MathTex tex="\mathbf{x}" />
                  </span>
                }
                value={thetaDeg}
                min={0}
                max={360}
                step={1}
                accentColor={COL_X}
                displayValue={`${thetaDeg}°`}
                onChange={handleThetaChange}
              />

              <div className="pt-2.5 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-200">
                  <span>
                    Stök fylkisins <MathTex tex="A" />
                  </span>
                  <MathTex
                    tex={`\\begin{bmatrix} ${fmtNum(matrix[0][0])} & ${fmtNum(
                      matrix[0][1]
                    )} \\\\ ${fmtNum(matrix[1][0])} & ${fmtNum(
                      matrix[1][1]
                    )} \\end{bmatrix}`}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <ColorSlider
                    label={<MathTex tex="a" />}
                    value={matrix[0][0]}
                    min={-3}
                    max={3}
                    step={0.5}
                    accentColor="#fb7185"
                    onChange={(v) => handleCellChange(0, 0, v)}
                  />
                  <ColorSlider
                    label={<MathTex tex="b" />}
                    value={matrix[0][1]}
                    min={-3}
                    max={3}
                    step={0.5}
                    accentColor="#34d399"
                    onChange={(v) => handleCellChange(0, 1, v)}
                  />
                  <ColorSlider
                    label={<MathTex tex="c" />}
                    value={matrix[1][0]}
                    min={-3}
                    max={3}
                    step={0.5}
                    accentColor="#fb7185"
                    onChange={(v) => handleCellChange(1, 0, v)}
                  />
                  <ColorSlider
                    label={<MathTex tex="d" />}
                    value={matrix[1][1]}
                    min={-3}
                    max={3}
                    step={0.5}
                    accentColor="#34d399"
                    onChange={(v) => handleCellChange(1, 1, v)}
                  />
                </div>
              </div>

              {/* Characteristic Polynomial & Verdict */}
              <div className="pt-2.5 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
                <div className="rounded-lg bg-white dark:bg-slate-900 px-2.5 py-2 border border-slate-200 dark:border-slate-800 text-center text-xs overflow-x-auto">
                  <MathTex
                    tex={formatCharPolyTex(eigenInfo.trace, eigenInfo.det)}
                  />
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500 dark:text-slate-400">
                    Aðgreinir (<MathTex tex="\Delta = \text{tr}(A)^2 - 4\det A" />):
                  </span>
                  <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                    {fmtNum(eigenInfo.discriminant)}
                  </span>
                </div>

                <div
                  className={`rounded-lg p-2.5 text-xs leading-relaxed border flex items-start gap-2 ${
                    eigenInfo.isRealDiagonalizable
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-900 dark:text-emerald-200'
                      : 'bg-rose-500/10 border-rose-500/30 text-rose-900 dark:text-rose-200'
                  }`}
                >
                  {eigenInfo.isRealDiagonalizable ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500 mt-0.5" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 shrink-0 text-rose-500 mt-0.5" />
                  )}
                  <div>
                    <p className="font-bold">
                      {eigenInfo.isRealDiagonalizable
                        ? 'Hornalínugeranlegt yfir ℝ'
                        : 'Ekki hornalínugeranlegt yfir ℝ'}
                    </p>
                    <p className="mt-0.5 opacity-90 text-[11px]">
                      {eigenInfo.kind === 'two_real' &&
                        'Tvö ólík rauneigingildi gefa 2 línulega óháða eiginvigra.'}
                      {eigenInfo.kind === 'repeated_isotropic' &&
                        'A = λI: sérhver vigur í ℝ² er eiginvigur.'}
                      {eigenInfo.kind === 'repeated_defective' &&
                        'Tvöfalt eigingildi en eiginrúmið hefur aðeins vídd 1 — vantar 2. eiginvigur í P!'}
                      {eigenInfo.kind === 'complex' &&
                        'Engir raun-eiginvigrar í ℝ² — fylkið snýr öllum vigrum.'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* TAB B: 3D SPECTRAL THEOREM COCKPIT */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-8 space-y-2.5">
              <Scene3D
                dark={dark}
                axisLength={2.8}
                cameraPosition={[4.8, 3.4, 4.8]}
                planes={spectralPlanes3D}
                lines={spectralLines3D}
                vectors={spectralVectors3D}
                rightAngles={spectralRightAngles3D}
                className="h-[420px] xl:h-[470px]"
              />

              <div className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 px-3.5 py-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium text-emerald-600 dark:text-emerald-400">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                  2D Eiginslétta <MathTex tex="E_3" /> (<MathTex tex="\lambda_1 = 3" />)
                </span>
                <span className="inline-flex items-center gap-1.5 font-medium text-rose-500">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                  1D Eiginlína <MathTex tex="E_{-3}" /> (<MathTex tex="\lambda_2 = -3" />)
                </span>
                <span className="inline-flex items-center gap-1.5 font-medium text-amber-500">
                  <span className="h-2.5 w-2.5 rounded-sm bg-amber-400" />
                  <MathTex tex="90^\circ" /> hornrétt
                </span>
              </div>
            </div>

            <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-3.5 space-y-3 max-h-[560px] overflow-y-auto">
              <span className="block text-xs font-bold text-indigo-600 dark:text-indigo-400">
                Samhverft fylki úr Fyrirlestri 23 (<MathTex tex="A^T = A" />)
              </span>

              <div className="rounded-lg bg-white dark:bg-slate-900 p-2.5 border border-slate-200 dark:border-slate-800 text-center text-xs overflow-x-auto">
                <MathTex
                  tex="A = \begin{bmatrix} 1 & -2 & 2 \\ -2 & 1 & 2 \\ 2 & 2 & 1 \end{bmatrix}"
                  block
                />
                <MathTex tex="\det(A - \lambda I) = -(\lambda - 3)^2(\lambda + 3)" />
              </div>

              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                <MathText
                  text={
                    'Eiginlínan $E_{-3} = \\text{Span}\\{(1,1,-1)\\}$ stendur sjálfkrafa **$90^\\circ$ hornrétt** á alla eiginsléttuna $E_3$ ($x_1 + x_2 - x_3 = 0$) vegna Rófsetningarinnar.'
                  }
                />
              </p>

              <button
                onClick={() => setShowOrthonormalBasis((v) => !v)}
                className={`w-full flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-bold transition shadow-xs ${
                  showOrthonormalBasis
                    ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                    : 'bg-indigo-600 text-white hover:bg-indigo-500'
                }`}
              >
                <Sparkles className="h-4 w-4 shrink-0" />
                <span>
                  {showOrthonormalBasis
                    ? 'Sýni þverstaðlaðan grunn {u₁, u₂, u₃}'
                    : 'Beita Gram-Schmidt → þverstaðlaður grunnur'}
                </span>
              </button>

              {showOrthonormalBasis && (
                <div className="rounded-lg bg-white dark:bg-slate-900 p-2.5 border border-slate-200 dark:border-slate-800 text-[11px] overflow-x-auto">
                  <MathTex
                    tex="P = \begin{bmatrix} 1/\sqrt{2} & -1/\sqrt{6} & 1/\sqrt{3} \\ 0 & 2/\sqrt{6} & 1/\sqrt{3} \\ 1/\sqrt{2} & 1/\sqrt{6} & -1/\sqrt{3} \end{bmatrix}, \; D = \begin{bmatrix} 3 & 0 & 0 \\ 0 & 3 & 0 \\ 0 & 0 & -3 \end{bmatrix}"
                    block
                  />
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </ModuleShell>
  );
};

export default Module4Eigen;
