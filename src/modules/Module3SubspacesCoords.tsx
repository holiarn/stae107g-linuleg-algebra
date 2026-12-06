import React, { useState, useEffect, useMemo } from 'react';
import {
  Vec2,
  Vec3,
  add2,
  scale2,
  add3,
  scale3,
  det2,
  mulMat2Vec2,
  basisToMat2,
  changeOfCoords2D,
  fmtNum,
} from '../math/linalg';
import {
  Plane2D,
  Vector2DSpec,
  Line2DSpec,
  Point2DSpec,
  Segment2DSpec,
  BasisGrid2DSpec,
  DraggableHandle2D,
} from '../components/Plane2D';
import {
  Scene3D,
  Vector3DSpec,
  Plane3DSpec,
  Point3DSpec,
} from '../components/Scene3D';
import { MathTex, MathText } from '../components/MathTex';
import { ModuleShell, ExamBridgeData } from '../components/ModuleShell';
import { ChallengeHUD, MicroChallenge } from '../components/ChallengeHUD';
import { ColorSlider } from '../components/ColorSlider';
import { LiveCalcCard, texCol, texMat, texNumP } from '../components/LiveCalcCard';
import { ChangeOfBasisStudio, COB_PRESETS } from '../components/ChangeOfBasisStudio';
import { MODULE_3_QUESTIONS } from '../data/quizzes';
import { ModuleId, QuizScore } from '../hooks/useProgress';
import {
  Layers,
  Compass,
  ArrowLeftRight,
  CheckCircle2,
  XCircle,
  AlertTriangle,
} from 'lucide-react';

const COL_B1 = '#38bdf8'; // Sky
const COL_B2 = '#a78bfa'; // Violet
const COL_X = '#fbbf24'; // Amber/Gold
const COL_C1 = '#fb923c'; // Orange step c1*b1
const COL_C2 = '#34d399'; // Emerald step c2*b2

type SubsetId =
  | 'line_origin'
  | 'line_shifted'
  | 'cross_lines'
  | 'plane_origin'
  | 'plane_shifted';

interface SubsetSpec {
  id: SubsetId;
  shortLabel: string;
  tooltip: string;
  dimMode: '2D' | '3D';
  formulaTex: string;
  summary: string;
}

const SUBSETS: SubsetSpec[] = [
  {
    id: 'line_origin',
    shortLabel: 'y = 2x (2D)',
    tooltip: 'Lína um núllpunkt: y = 2x (ℝ²) — Gilt hlutrúm ✓',
    dimMode: '2D',
    formulaTex: 'H = \\{(x, y) \\in \\mathbb{R}^2 \\mid y = 2x\\}',
    summary: 'Gilt hlutrúm: inniheldur (0,0) og er lokað undir samlagningu og margföldun.',
  },
  {
    id: 'line_shifted',
    shortLabel: 'y = 2x + 1 (2D)',
    tooltip: 'Hliðruð lína: y = 2x + 1 (ℝ²) — Fellur á öllum 3 skilyrðum ✗',
    dimMode: '2D',
    formulaTex: 'H = \\{(x, y) \\in \\mathbb{R}^2 \\mid y = 2x + 1\\}',
    summary: 'Ekki hlutrúm: línan fer ekki í gegnum núllpunktinn (0,0) og fellur á öllum 3 skilyrðum.',
  },
  {
    id: 'cross_lines',
    shortLabel: 'Krosslínur x₁² - x₂² = 0',
    tooltip: 'Prófdæmi 2018: x₁² - x₂² = 0 (ℝ²) — Fellur á samlagningu ✗',
    dimMode: '2D',
    formulaTex: 'H = \\{(x_1, x_2) \\in \\mathbb{R}^2 \\mid x_1^2 - x_2^2 = 0\\}',
    summary: 'Uppfyllir 1 og 3, en fellur á skilyrði 2: summa vigra af ólíkum línum lendir utan H!',
  },
  {
    id: 'plane_origin',
    shortLabel: 'x + 2y - z = 0 (3D)',
    tooltip: 'Slétta um núllpunkt í ℝ³ — Gilt 2D hlutrúm ✓',
    dimMode: '3D',
    formulaTex: 'H = \\{(x, y, z) \\in \\mathbb{R}^3 \\mid x + 2y - z = 0\\}',
    summary: 'Gilt 2D hlutrúm í ℝ³ (Span{(1,0,1), (0,1,2)}).',
  },
  {
    id: 'plane_shifted',
    shortLabel: 'x + 2y - 3z = 1 (3D)',
    tooltip: 'Hliðruð slétta (Vinnustofa 8): fer ekki um núllpunkt ✗',
    dimMode: '3D',
    formulaTex: 'H = \\{(x, y, z) \\in \\mathbb{R}^3 \\mid x + 2y - 3z = 1\\}',
    summary: 'Ekki hlutrúm: (0,0,0) uppfyllir ekki jöfnuna (0 ≠ 1) og u + v lendir í sléttunni = 2.',
  },
];

interface CoordsPreset {
  id: string;
  label: string;
  tooltip: string;
  b1: Vec2;
  b2: Vec2;
  cB: Vec2;
  compareC?: boolean;
  c1Vec?: Vec2;
  c2Vec?: Vec2;
}

const COORDS_PRESETS: CoordsPreset[] = [
  {
    id: 'lec15',
    label: 'Fyrirlestur 15',
    tooltip: 'b₁=(-1,2), b₂=(-3,1) · Finndu [x]_B þannig að x=(2,1)',
    b1: [-1, 2],
    b2: [-3, 1],
    cB: [0.5, 0],
    compareC: false,
  },
  {
    id: 'midterm_bc',
    label: 'Miðmisserispróf (B → C)',
    tooltip: 'B={(1,0),(1,3)}, C={(2,1),(-1,-1)}, [y]_B=(1,1) ⇒ [y]_C=(-1,-4)',
    b1: [1, 0],
    b2: [1, 3],
    cB: [1, 1],
    compareC: true,
    c1Vec: [2, 1],
    c2Vec: [-1, -1],
  },
  {
    id: 'skewed_default',
    label: 'Skekkt grunnkerfi',
    tooltip: 'b₁=(2,1), b₂=(0.5,2), [x]_B=(1.5,1)',
    b1: [2, 1],
    b2: [0.5, 2],
    cB: [1.5, 1],
    compareC: false,
  },
];

export interface Module3SubspacesCoordsProps {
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

export const Module3SubspacesCoords: React.FC<Module3SubspacesCoordsProps> = ({
  dark,
  completedChallenges,
  quizScore,
  onCompleteChallenge,
  onAnswerQuestion,
  onResetQuiz,
}) => {
  const [activeTab, setActiveTab] = useState<'subspace' | 'coords' | 'cob'>('subspace');
  const [cobPresetId, setCobPresetId] = useState<string>('lec15_ex3');

  // Tab A State
  const [subsetId, setSubsetId] = useState<SubsetId>('line_origin');
  const [paramT, setParamT] = useState<number>(1.2);
  const [paramS, setParamS] = useState<number>(1.0);
  const [scalarC, setScalarC] = useState<number>(-1.5);

  const activeSubset = useMemo(
    () => SUBSETS.find((s) => s.id === subsetId) ?? SUBSETS[0],
    [subsetId]
  );

  const subspaceEval = useMemo(() => {
    const tol = 1e-4;

    if (subsetId === 'line_origin') {
      const u: Vec2 = [paramT, 2 * paramT];
      const v: Vec2 = [-0.6 * paramS, -1.2 * paramS];
      const sum = add2(u, v);
      const cu = scale2(u, scalarC);
      const inH = (p: Vec2) => Math.abs(p[1] - 2 * p[0]) < tol;
      return {
        mode: '2d' as const,
        u2: u,
        v2: v,
        sum2: sum,
        cu2: cu,
        ax1: inH([0, 0]),
        ax2: inH(sum),
        ax3: inH(cu),
      };
    }

    if (subsetId === 'line_shifted') {
      const u: Vec2 = [paramT * 0.8, 2 * (paramT * 0.8) + 1];
      const v: Vec2 = [-paramS * 0.8, 2 * (-paramS * 0.8) + 1];
      const sum = add2(u, v);
      const cu = scale2(u, scalarC);
      const inH = (p: Vec2) => Math.abs(p[1] - (2 * p[0] + 1)) < tol;
      return {
        mode: '2d' as const,
        u2: u,
        v2: v,
        sum2: sum,
        cu2: cu,
        ax1: inH([0, 0]),
        ax2: inH(sum),
        ax3: inH(cu),
      };
    }

    if (subsetId === 'cross_lines') {
      const u: Vec2 = [paramT, paramT];
      const v: Vec2 = [paramS, -paramS];
      const sum = add2(u, v);
      const cu = scale2(u, scalarC);
      const inH = (p: Vec2) => Math.abs(p[0] * p[0] - p[1] * p[1]) < tol;
      return {
        mode: '2d' as const,
        u2: u,
        v2: v,
        sum2: sum,
        cu2: cu,
        ax1: inH([0, 0]),
        ax2: inH(sum),
        ax3: inH(cu),
      };
    }

    if (subsetId === 'plane_origin') {
      const a1: Vec3 = [1, 0, 1];
      const a2: Vec3 = [0, 1, 2];
      const u = add3(scale3(a1, paramT), scale3(a2, 0.4));
      const v = add3(scale3(a1, -0.4), scale3(a2, paramS * 0.8));
      const sum = add3(u, v);
      const cu = scale3(u, scalarC);
      const inH = (p: Vec3) => Math.abs(p[0] + 2 * p[1] - p[2]) < tol;
      return {
        mode: '3d' as const,
        u3: u,
        v3: v,
        sum3: sum,
        cu3: cu,
        planeOrigin: [0, 0, 0] as Vec3,
        planeU: a1,
        planeV: a2,
        ax1: inH([0, 0, 0]),
        ax2: inH(sum),
        ax3: inH(cu),
      };
    }

    const p0: Vec3 = [1, 0, 0];
    const d1: Vec3 = [-2, 1, 0];
    const d2: Vec3 = [3, 0, 1];
    const u = add3(p0, add3(scale3(d1, paramT * 0.45), scale3(d2, 0.25)));
    const v = add3(p0, add3(scale3(d1, -0.25), scale3(d2, paramS * 0.45)));
    const sum = add3(u, v);
    const cu = scale3(u, scalarC);
    const inH = (p: Vec3) => Math.abs(p[0] + 2 * p[1] - 3 * p[2] - 1) < tol;
    return {
      mode: '3d' as const,
      u3: u,
      v3: v,
      sum3: sum,
      cu3: cu,
      planeOrigin: p0,
      planeU: d1,
      planeV: d2,
      ax1: inH([0, 0, 0]),
      ax2: inH(sum),
      ax3: inH(cu),
    };
  }, [subsetId, paramT, paramS, scalarC]);

  // Tab B State
  const [coordsPresetId, setCoordsPresetId] = useState<string>('skewed_default');
  const [coordMode, setCoordMode] = useState<'from_xB' | 'from_x'>('from_xB');
  const [coordsPanelTab, setCoordsPanelTab] = useState<'vector' | 'basis'>('vector');
  const [b1, setB1] = useState<Vec2>([2, 1]);
  const [b2, setB2] = useState<Vec2>([0.5, 2]);
  const [xBInput, setXBInput] = useState<Vec2>([1.5, 1]);
  const [xStdInput, setXStdInput] = useState<Vec2>([3.5, 3.5]);

  const [compareBasisC, setCompareBasisC] = useState<boolean>(false);
  const [c1Vec, setC1Vec] = useState<Vec2>([2, 1]);
  const [c2Vec, setC2Vec] = useState<Vec2>([-1, -1]);

  const PB = useMemo(() => basisToMat2(b1, b2), [b1, b2]);
  const PC = useMemo(() => basisToMat2(c1Vec, c2Vec), [c1Vec, c2Vec]);
  const detPB = useMemo(() => det2(PB), [PB]);
  const detPC = useMemo(() => det2(PC), [PC]);
  const isBSingular = Math.abs(detPB) < 0.05;
  const isCSingular = Math.abs(detPC) < 0.05;

  const coordTransform = useMemo(
    () => changeOfCoords2D(PB, PC, 0.05),
    [PB, PC]
  );

  const resolvedCoords = useMemo(() => {
    if (coordMode === 'from_xB') {
      const x = mulMat2Vec2(PB, xBInput);
      const xC =
        compareBasisC && coordTransform.P_C_from_B
          ? mulMat2Vec2(coordTransform.P_C_from_B, xBInput)
          : null;
      return { x, xB: xBInput, xC };
    } else {
      const x = xStdInput;
      const xB: Vec2 = coordTransform.PBInv
        ? mulMat2Vec2(coordTransform.PBInv, x)
        : [0, 0];
      const xC =
        compareBasisC && coordTransform.PCInv
          ? mulMat2Vec2(coordTransform.PCInv, x)
          : null;
      return { x, xB, xC };
    }
  }, [coordMode, PB, xBInput, xStdInput, compareBasisC, coordTransform]);

  // Auto-check Micro-challenges
  useEffect(() => {
    if (subsetId === 'cross_lines' && !subspaceEval.ax2) {
      onCompleteChallenge('m3_c1');
    }
  }, [subsetId, subspaceEval.ax2, onCompleteChallenge]);

  useEffect(() => {
    const isLec15Basis =
      Math.hypot(b1[0] - -1, b1[1] - 2) < 0.05 &&
      Math.hypot(b2[0] - -3, b2[1] - 1) < 0.05;
    const hitsTarget =
      Math.hypot(resolvedCoords.x[0] - 2, resolvedCoords.x[1] - 1) < 0.05;
    if (isLec15Basis && !isBSingular && hitsTarget) {
      onCompleteChallenge('m3_c2');
    }
  }, [b1, b2, isBSingular, resolvedCoords.x, onCompleteChallenge]);

  useEffect(() => {
    if (activeTab === 'coords' && isBSingular) {
      onCompleteChallenge('m3_c3');
    }
  }, [activeTab, isBSingular, onCompleteChallenge]);

  const handleSelectCoordsPreset = (p: CoordsPreset) => {
    setCoordsPresetId(p.id);
    setB1([...p.b1]);
    setB2([...p.b2]);
    setCoordMode('from_xB');
    setXBInput([...p.cB]);
    setXStdInput(mulMat2Vec2(basisToMat2(p.b1, p.b2), p.cB));
    if (p.compareC && p.c1Vec && p.c2Vec) {
      setCompareBasisC(true);
      setC1Vec([...p.c1Vec]);
      setC2Vec([...p.c2Vec]);
    } else {
      setCompareBasisC(false);
    }
  };

  // Tab A Visuals
  const tabA2DVisuals = useMemo(() => {
    if (subspaceEval.mode !== '2d') return null;
    const lines: Line2DSpec[] = [];
    const segments: Segment2DSpec[] = [];
    const vectors: Vector2DSpec[] = [];
    const points: Point2DSpec[] = [];

    if (subsetId === 'line_origin') {
      lines.push({ slopeIntercept: [0, 2], color: '#06b6d4', width: 2.8, glow: true });
    } else if (subsetId === 'line_shifted') {
      lines.push({ slopeIntercept: [1, 2], color: '#06b6d4', width: 2.8 });
    } else if (subsetId === 'cross_lines') {
      lines.push(
        { dir: [1, 1], color: '#06b6d4', width: 2.6, label: 'x₂ = x₁' },
        { dir: [1, -1], color: '#06b6d4', width: 2.6, label: 'x₂ = -x₁' }
      );
    }

    points.push({
      pos: [0, 0],
      color: subspaceEval.ax1 ? '#10b981' : '#ef4444',
      radius: 6,
      label: subspaceEval.ax1 ? '0 ∈ H ✓' : '0 ∉ H ✗',
    });

    segments.push(
      {
        from: subspaceEval.u2,
        to: subspaceEval.sum2,
        color: subspaceEval.ax2 ? '#10b981' : '#ef4444',
        dashed: true,
        width: 1.6,
      },
      {
        from: subspaceEval.v2,
        to: subspaceEval.sum2,
        color: subspaceEval.ax2 ? '#10b981' : '#ef4444',
        dashed: true,
        width: 1.6,
      }
    );

    vectors.push(
      { to: subspaceEval.u2, color: COL_B1, label: 'u', width: 2.8 },
      { to: subspaceEval.v2, color: COL_B2, label: 'v', width: 2.8 },
      {
        to: subspaceEval.sum2,
        color: subspaceEval.ax2 ? '#34d399' : '#fb7185',
        label: subspaceEval.ax2 ? 'u+v ∈ H' : 'u+v ∉ H',
        width: 3,
        glow: !subspaceEval.ax2,
      },
      {
        to: subspaceEval.cu2,
        color: subspaceEval.ax3 ? '#14b8a6' : '#f43f5e',
        label: subspaceEval.ax3 ? 'c·u ∈ H' : 'c·u ∉ H',
        dashed: true,
        width: 2.4,
      }
    );

    return { lines, segments, vectors, points };
  }, [subspaceEval, subsetId]);

  const tabA3DVisuals = useMemo(() => {
    if (subspaceEval.mode !== '3d') return null;
    const planes: Plane3DSpec[] = [
      {
        origin: subspaceEval.planeOrigin,
        u: subspaceEval.planeU,
        v: subspaceEval.planeV,
        size: 3.4,
        color: '#06b6d4',
        opacity: 0.22,
        texLabel: 'H',
      },
    ];
    const points: Point3DSpec[] = [
      {
        pos: [0, 0, 0],
        color: subspaceEval.ax1 ? '#10b981' : '#ef4444',
        radius: 0.11,
        texLabel: subspaceEval.ax1 ? '\\mathbf{0} \\in H' : '\\mathbf{0} \\notin H',
      },
    ];
    const vectors: Vector3DSpec[] = [
      { to: subspaceEval.u3, color: COL_B1, texLabel: '\\mathbf{u}' },
      { to: subspaceEval.v3, color: COL_B2, texLabel: '\\mathbf{v}' },
      {
        to: subspaceEval.sum3,
        color: subspaceEval.ax2 ? '#34d399' : '#fb7185',
        texLabel: subspaceEval.ax2
          ? '\\mathbf{u}+\\mathbf{v} \\in H'
          : '\\mathbf{u}+\\mathbf{v} \\notin H',
      },
      {
        to: subspaceEval.cu3,
        color: subspaceEval.ax3 ? '#14b8a6' : '#f43f5e',
        dashed: true,
        texLabel: subspaceEval.ax3 ? 'c\\mathbf{u} \\in H' : 'c\\mathbf{u} \\notin H',
      },
    ];
    return { planes, points, vectors };
  }, [subspaceEval]);

  // Tab B Visuals + Direct 2D Dragging for b1, b2, and x
  const tabB2DVisuals = useMemo(() => {
    const grids: BasisGrid2DSpec[] = [];
    if (!isBSingular) {
      grids.push({
        b1,
        b2,
        color: dark ? 'rgba(56, 189, 248, 0.24)' : 'rgba(8, 145, 178, 0.22)',
        lineWidth: 1.1,
        count: 9,
      });
    }
    if (compareBasisC && !isCSingular) {
      grids.push({
        b1: c1Vec,
        b2: c2Vec,
        color: dark ? 'rgba(236, 72, 153, 0.2)' : 'rgba(219, 39, 119, 0.18)',
        lineWidth: 1,
        count: 9,
      });
    }

    const lines: Line2DSpec[] = [];
    if (isBSingular) {
      const dom =
        Math.hypot(b1[0], b1[1]) >= Math.hypot(b2[0], b2[1]) ? b1 : b2;
      lines.push({
        dir: dom,
        color: '#ef4444',
        dashed: true,
        width: 2.8,
        glow: true,
        label: 'Hrunið 1D spann!',
      });
    }

    const step1 = scale2(b1, resolvedCoords.xB[0]);
    const vectors: Vector2DSpec[] = [
      { to: b1, color: COL_B1, label: 'b₁', width: 2.8 },
      { to: b2, color: COL_B2, label: 'b₂', width: 2.8 },
    ];

    if (compareBasisC) {
      vectors.push(
        { to: c1Vec, color: '#ec4899', label: 'c₁', dashed: true, width: 2.2 },
        { to: c2Vec, color: '#d946ef', label: 'c₂', dashed: true, width: 2.2 }
      );
    }

    if (!isBSingular) {
      vectors.push(
        {
          from: [0, 0],
          to: step1,
          color: COL_C1,
          dashed: true,
          width: 2.6,
          label: `${fmtNum(resolvedCoords.xB[0], 2)}·b₁`,
        },
        {
          from: step1,
          to: resolvedCoords.x,
          color: COL_C2,
          dashed: true,
          width: 2.6,
          label: `${fmtNum(resolvedCoords.xB[1], 2)}·b₂`,
        },
        {
          to: resolvedCoords.x,
          color: COL_X,
          width: 3.4,
          glow: true,
          label: 'x',
        }
      );
    }

    const points: Point2DSpec[] = [];
    if (coordsPresetId === 'lec15') {
      points.push({
        pos: [2, 1],
        color: '#22c55e',
        radius: 6,
        label: 'Markmið: (2, 1)',
      });
    }

    const handles: DraggableHandle2D[] = [
      {
        id: 'b1',
        position: b1,
        color: COL_B1,
        snap: 0.5,
        onDrag: (nextPos) => {
          setCoordsPresetId('custom');
          setB1(nextPos);
        },
      },
      {
        id: 'b2',
        position: b2,
        color: COL_B2,
        snap: 0.5,
        onDrag: (nextPos) => {
          setCoordsPresetId('custom');
          setB2(nextPos);
        },
      },
    ];

    if (!isBSingular) {
      handles.push({
        id: 'x_vec',
        position: resolvedCoords.x,
        color: COL_X,
        snap: 0.5,
        onDrag: (nextX) => {
          setXStdInput(nextX);
          if (coordTransform.PBInv) {
            const nextXB = mulMat2Vec2(coordTransform.PBInv, nextX);
            setXBInput([
              Math.round(nextXB[0] * 100) / 100,
              Math.round(nextXB[1] * 100) / 100,
            ]);
          }
        },
      });
    }

    return { grids, lines, vectors, points, handles };
  }, [
    b1,
    b2,
    isBSingular,
    compareBasisC,
    isCSingular,
    c1Vec,
    c2Vec,
    resolvedCoords,
    coordsPresetId,
    coordTransform.PBInv,
    dark,
  ]);

  const challenges: MicroChallenge[] = [
    {
      id: 'm3_c1',
      title: 'Gagndæmi á krosslínum (Prófdæmi 2018)',
      description:
        "Opnaðu 'Krosslínur ($x_1^2 - x_2^2 = 0$)' og finndu $\\mathbf{u}$ og $\\mathbf{v}$ í menginu þannig að summan $\\mathbf{u} + \\mathbf{v}$ lendi UTAN mengisins.",
      hint: 'Veldu „Krosslínur x₁² - x₂² = 0“ í Hlutrúmaprófaranum með $t \\neq 0$ og $s \\neq 0$.',
      completed: Boolean(completedChallenges['m3_c1']),
    },
    {
      id: 'm3_c2',
      title: 'Lestu B-hnit í Fyrirlestri 15',
      description:
        'Í B-hnitum (Fyrirlestur 15): stilltu $[\\mathbf{x}]_{\\mathcal{B}}$ þannig að venjulegur vigur verði $\\mathbf{x} = (2, 1)$.',
      hint: 'Skiptu yfir í „B-hnit“, veldu „Fyrirlestur 15“ og dragðu $\\mathbf{x}$ í $(2, 1)$ (eða stilltu $c_1 = 1, c_2 = -1$).',
      completed: Boolean(completedChallenges['m3_c2']),
    },
    {
      id: 'm3_c3',
      title: 'Láttu skekkta hnitakerfið hrynja',
      description:
        'Gerðu $\\mathbf{b}_1$ og $\\mathbf{b}_2$ línulega háða í B-hnitakerfinu og sjáðu hnitakerfið hrynja.',
      hint: 'Í flipanum „B-hnit“, dragðu örvaroddinn $\\mathbf{b}_2$ ofan á sömu línu og $\\mathbf{b}_1$ svo $\\det P_{\\mathcal{B}} = 0$.',
      completed: Boolean(completedChallenges['m3_c3']),
    },
  ];

  const examBridge: ExamBridgeData = {
    theoremTitle: 'Hvernig birtist þetta á lokaprófi? (Kaflar 4.1–4.5 & 4.7)',
    theoremStatement:
      'Til að **afsanna** að mengi $H$ sé hlutrúm dugar **EITT tölulegt gagndæmi** fyrir fullt hús stiga (t.d. að sýna að $\\mathbf{0} \\notin H$, eða nefna tvo ákveðna vigra í $H$ þar sem summan lendir utan $H$). Til að **sanna** að $H$ sé hlutrúm má annaðhvort sannreyna öll 3 skilyrðin fyrir almenna vigra $\\mathbf{u}, \\mathbf{v} \\in H$ og $c \\in \\mathbb{R}$, EÐA skrifa $H$ sem $\\text{Nul } A$ eða $\\text{Span}\\{\\mathbf{v}_1, \\dots, \\mathbf{v}_k\\}$ og vísa beint í setningu!',
    verificationTitle: 'Formúlublað fyrir hnitaskipti (B-hnit og B → C)',
    verificationSteps: [
      '**Úr $\\mathcal{B}$-hnitum í venjuleg hnit:** $\\mathbf{x} = P_{\\mathcal{B}}[\\mathbf{x}]_{\\mathcal{B}}$ (bein fylkjamargföldun þar sem dálkar $P_{\\mathcal{B}}$ eru grunnvigrarnir).',
      '**Úr venjulegum hnitum í $\\mathcal{B}$-hnit:** $[\\mathbf{x}]_{\\mathcal{B}} = P_{\\mathcal{B}}^{-1}\\mathbf{x}$ (leysa $[P_{\\mathcal{B}} \\mid \\mathbf{x}]$ með Gauss-eyðingu).',
      '**Hnitaskipti milli tveggja grunna ($\\mathcal{B} \\to \\mathcal{C}$):** $P_{\\mathcal{C}\\leftarrow\\mathcal{B}} = P_{\\mathcal{C}}^{-1} P_{\\mathcal{B}}$ fæst með því að radðeyða $[\\mathbf{c}_1 \\; \\mathbf{c}_2 \\mid \\mathbf{b}_1 \\; \\mathbf{b}_2] \\sim [I \\mid P_{\\mathcal{C}\\leftarrow\\mathcal{B}}]$.',
    ],
    verificationFormulaTex:
      '\\mathbf{x} = P_{\\mathcal{B}}[\\mathbf{x}]_{\\mathcal{B}}, \\qquad [\\mathbf{x}]_{\\mathcal{C}} = P_{\\mathcal{C}\\leftarrow\\mathcal{B}}[\\mathbf{x}]_{\\mathcal{B}}, \\qquad P_{\\mathcal{C}\\leftarrow\\mathcal{B}} = P_{\\mathcal{C}}^{-1} P_{\\mathcal{B}}',
    examTip:
      'Gættu röðunarinnar í $[P_{\\mathcal{C}} \\mid P_{\\mathcal{B}}] \\sim [I \\mid P_{\\mathcal{C}\\leftarrow\\mathcal{B}}]$: **nýi grunnurinn** $\\mathcal{C}$ (sem þú ert að fara *til*) fer alltaf **vinstra megin** svo hann breytist í einingarfylkið $I$!',
  };

  return (
    <ModuleShell
      moduleId="mod3"
      moduleNumber={3}
      subtitle="Prófaðu hlutrúmaskilyrðin þrjú sjónrænt í 2D og 3D, og lærðu hvernig grunnur B býr til sitt eigið skekkta hnitakerfi."
      connectionText={
        'Hingað til höfum við unnið í $\\mathbb{R}^n$ með staðalgrunninum. Nú **alhæfum** við: vigurrúm og hlutrúm eins og $\\text{Col } A$ og $\\text{Nul } A$ (úr Módúl 2) eru mengi sem eru lokuð undir línulegum samantektum (Módúll 1). Grunnur $\\mathcal{B}$ gefur okkur **nýtt hnitakerfi**: sami vigurinn $\\mathbf{x}$ fær ný hnit $[\\mathbf{x}]_{\\mathcal{B}}$, og fylkið $P_{\\mathcal{B}}$ þýðir á milli — það verður lykillinn að hornalínugeringu í Módúl 4.'
      }
      coreIdeaText={
        '**Hlutrúm** $H \\subseteq V$ er hlutmengi sem hegðar sér eins og sjálfstætt vigurrúm — það verður að (1) innihalda núllvigurinn $\\mathbf{0}$, (2) vera lokað undir samlagningu ($\\mathbf{u} + \\mathbf{v} \\in H$) og (3) vera lokað undir margföldun með fastatölu ($c\\mathbf{u} \\in H$). **Grunnur** $\\mathcal{B} = \\{\\mathbf{b}_1, \\dots, \\mathbf{b}_n\\}$ er línulega óháð spannandi mengi sem leggur sitt eigið hnitakerfi yfir rúmið þar sem hver vigur fær einkvæm **$\\mathcal{B}$-hnit**.'
      }
      coreFormulaTex={
        '\\mathbf{0} \\in H, \\;\\; \\mathbf{u}+\\mathbf{v} \\in H, \\;\\; c\\mathbf{u} \\in H \\qquad\\Big|\\qquad \\mathbf{x} = P_{\\mathcal{B}}[\\mathbf{x}]_{\\mathcal{B}}'
      }
      coreFormulaCaption={
        'Hnitaskiptafylkið milli grunna $\\mathcal{B}$ og $\\mathcal{C}$ er $P_{\\mathcal{C}\\leftarrow\\mathcal{B}} = P_{\\mathcal{C}}^{-1} P_{\\mathcal{B}}$.'
      }
      challenges={challenges}
      examBridge={examBridge}
      questions={MODULE_3_QUESTIONS}
      quizScore={quizScore}
      onAnswerQuestion={onAnswerQuestion}
      onResetQuiz={onResetQuiz}
    >
      <div className="space-y-3">
        {/* Compact Sub-Tab + Preset/Subset Pill Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200 dark:border-slate-800">
          <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800/80 p-0.5 border border-slate-200 dark:border-slate-700">
            <button
              onClick={() => setActiveTab('subspace')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                activeTab === 'subspace'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>Hlutrúmaprófari</span>
            </button>
            <button
              onClick={() => setActiveTab('coords')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                activeTab === 'coords'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Compass className="h-3.5 w-3.5" />
              <span>B-hnit</span>
            </button>
            <button
              onClick={() => setActiveTab('cob')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                activeTab === 'cob'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
              <span>Hnitaskipti (B ↔ E ↔ C)</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {activeTab === 'subspace'
              ? SUBSETS.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => {
                      setSubsetId(s.id);
                      setParamT(1.2);
                      setParamS(1.0);
                      setScalarC(-1.5);
                    }}
                    title={s.tooltip}
                    className={`rounded-full px-2.5 py-1 text-xs font-bold border transition ${
                      subsetId === s.id
                        ? 'bg-indigo-600 text-white border-indigo-500'
                        : 'bg-slate-100 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-indigo-400'
                    }`}
                  >
                    {s.shortLabel}
                  </button>
                ))
              : activeTab === 'coords'
              ? COORDS_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => handleSelectCoordsPreset(p)}
                    title={p.tooltip}
                    className={`rounded-full px-2.5 py-1 text-xs font-bold border transition ${
                      coordsPresetId === p.id
                        ? 'bg-indigo-600 text-white border-indigo-500'
                        : 'bg-slate-100 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-indigo-400'
                    }`}
                  >
                    {p.label}
                  </button>
                ))
              : COB_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => setCobPresetId(p.id)}
                    title={p.tooltip}
                    className={`rounded-full px-2.5 py-1 text-xs font-bold border transition ${
                      cobPresetId === p.id
                        ? 'bg-indigo-600 text-white border-indigo-500'
                        : 'bg-slate-100 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-indigo-400'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
          </div>
        </div>

        {/* ==========================================
            TAB A: SUBSPACE TESTER COCKPIT
           ========================================== */}
        {activeTab === 'cob' ? (
          <ChangeOfBasisStudio
            dark={dark}
            presetId={cobPresetId}
            onPresetChange={setCobPresetId}
          />
        ) : activeTab === 'subspace' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-8 space-y-2.5">
              <ChallengeHUD challenges={challenges} />

              {subspaceEval.mode === '2d' && tabA2DVisuals ? (
                <Plane2D
                  range={4.5}
                  dark={dark}
                  lines={tabA2DVisuals.lines}
                  segments={tabA2DVisuals.segments}
                  vectors={tabA2DVisuals.vectors}
                  points={tabA2DVisuals.points}
                  className="h-[395px] xl:h-[455px]"
                />
              ) : tabA3DVisuals ? (
                <Scene3D
                  dark={dark}
                  axisLength={4}
                  cameraPosition={[5.8, 4.2, 5.8]}
                  planes={tabA3DVisuals.planes}
                  points={tabA3DVisuals.points}
                  vectors={tabA3DVisuals.vectors}
                  className="h-[395px] xl:h-[455px]"
                />
              ) : null}

              {/* 3 Live Axiom Badges Strip */}
              <div className="grid grid-cols-3 gap-2">
                {[
                  ['1. \\mathbf{0} \\in H', subspaceEval.ax1, 'Núllvigur'],
                  ['2. \\mathbf{u}+\\mathbf{v} \\in H', subspaceEval.ax2, 'Samlagning'],
                  ['3. c\\mathbf{u} \\in H', subspaceEval.ax3, 'Margföldun'],
                ].map(([tex, passed, desc]) => (
                  <div
                    key={tex as string}
                    className={`rounded-xl border px-3 py-2 flex items-center gap-2 ${
                      passed
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200'
                        : 'border-rose-500/50 bg-rose-500/10 text-rose-800 dark:text-rose-200'
                    }`}
                  >
                    {passed ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                    ) : (
                      <XCircle className="h-4 w-4 shrink-0 text-rose-500" />
                    )}
                    <div className="min-w-0">
                      <div className="text-xs font-bold">
                        <MathTex tex={tex as string} />
                      </div>
                      <div className="text-[10px] opacity-80 truncate">
                        {desc as string}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-3.5 space-y-3.5 max-h-[620px] overflow-y-auto">
              <div className="rounded-lg bg-white dark:bg-slate-900 p-2.5 border border-slate-200 dark:border-slate-800 text-center text-xs overflow-x-auto">
                <MathTex tex={activeSubset.formulaTex} block />
              </div>

              <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                {activeSubset.summary}
              </p>

              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-3">
                <span className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                  Prófunarvigrar <MathTex tex="\mathbf{u}, \mathbf{v} \in H" /> og fasti{' '}
                  <MathTex tex="c" />:
                </span>

                <ColorSlider
                  label={
                    <span>
                      Stiki <MathTex tex="t" /> fyrir <MathTex tex="\mathbf{u}" />
                    </span>
                  }
                  value={paramT}
                  min={-2}
                  max={2}
                  step={0.2}
                  accentColor={COL_B1}
                  onChange={setParamT}
                />

                <ColorSlider
                  label={
                    <span>
                      Stiki <MathTex tex="s" /> fyrir <MathTex tex="\mathbf{v}" />
                    </span>
                  }
                  value={paramS}
                  min={-2}
                  max={2}
                  step={0.2}
                  accentColor={COL_B2}
                  onChange={setParamS}
                />

                <ColorSlider
                  label={
                    <span>
                      Fasti <MathTex tex="c" /> fyrir <MathTex tex="c\mathbf{u}" />
                    </span>
                  }
                  value={scalarC}
                  min={-2}
                  max={2}
                  step={0.25}
                  accentColor="#14b8a6"
                  onChange={setScalarC}
                />
              </div>
            </div>
          </div>
        ) : (
          /* ==========================================
             TAB B: B-COORDINATES COCKPIT
             ========================================== */
          <div className="space-y-2.5">
            {isBSingular && (
              <div className="rounded-xl border border-rose-500/60 bg-rose-500/15 px-3.5 py-2 flex items-center gap-2.5 text-xs font-bold text-rose-800 dark:text-rose-200">
                <AlertTriangle className="h-4 w-4 shrink-0 text-rose-500" />
                <span>
                  Ekki grunnur! <MathTex tex="\mathbf{b}_1" /> og{' '}
                  <MathTex tex="\mathbf{b}_2" /> eru línulega háðir (
                  <MathTex tex="\det P_{\mathcal{B}} = 0" />).
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              <div className="lg:col-span-8 space-y-2.5">
                <ChallengeHUD challenges={challenges} />

                <Plane2D
                  range={5}
                  dark={dark}
                  faintStandardGrid
                  customGrids={tabB2DVisuals.grids}
                  lines={tabB2DVisuals.lines}
                  vectors={tabB2DVisuals.vectors}
                  points={tabB2DVisuals.points}
                  draggableHandles={tabB2DVisuals.handles}
                  helperHint="Dragðu b₁, b₂ og x beint á grindinni · Shift fyrir fínstillingu"
                  className="h-[395px] xl:h-[455px]"
                />

                {/* Compact Metrics Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 px-3 py-2">
                    <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      Venjuleg hnit <MathTex tex="\mathbf{x}" />
                    </div>
                    <div className="font-mono text-xs font-extrabold text-amber-500">
                      ({fmtNum(resolvedCoords.x[0], 2)},{' '}
                      {fmtNum(resolvedCoords.x[1], 2)})
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 px-3 py-2">
                    <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      <MathTex tex="[\mathbf{x}]_{\mathcal{B}}" />
                    </div>
                    <div className="font-mono text-xs font-extrabold text-sky-500">
                      {isBSingular
                        ? 'Óskilgreint'
                        : `(${fmtNum(resolvedCoords.xB[0], 2)}, ${fmtNum(
                            resolvedCoords.xB[1],
                            2
                          )})`}
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 px-3 py-2">
                    <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      <MathTex tex="\det P_{\mathcal{B}}" />
                    </div>
                    <div
                      className={`font-mono text-xs font-extrabold ${
                        isBSingular
                          ? 'text-rose-500'
                          : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {fmtNum(detPB, 2)} {isBSingular ? '(Háðir!)' : '(Grunnur ✓)'}
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 px-3 py-2 flex items-center">
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-bold cursor-pointer select-none text-pink-600 dark:text-pink-400">
                      <input
                        type="checkbox"
                        checked={compareBasisC}
                        onChange={(e) => setCompareBasisC(e.target.checked)}
                        className="rounded accent-pink-500"
                      />
                      <span>Bera saman við C</span>
                    </label>
                  </div>
                </div>
              </div>

              {/* Right Column: Compact Tabbed Control Panel */}
              <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-3.5 space-y-3 max-h-[620px] overflow-y-auto">
                <LiveCalcCard
                  caption={
                    coordMode === 'from_xB' ? (
                      <>
                        Úr <MathTex tex="\mathcal{B}" />-hnitum í staðalhnit:
                      </>
                    ) : (
                      <>
                        Úr staðalhnitum í <MathTex tex="\mathcal{B}" />-hnit (leysum{' '}
                        <MathTex tex="P_{\mathcal{B}}[\mathbf{x}]_{\mathcal{B}} = \mathbf{x}" />):
                      </>
                    )
                  }
                  lines={
                    isBSingular
                      ? [`\\det P_{\\mathcal{B}} = ${fmtNum(detPB, 3)} \\approx 0`]
                      : [
                          `\\mathbf{x} = P_{\\mathcal{B}}[\\mathbf{x}]_{\\mathcal{B}} = ${texMat(PB)}${texCol(
                            resolvedCoords.xB
                          )}`,
                          `= ${texNumP(resolvedCoords.xB[0])}${texCol(b1)} + ${texNumP(
                            resolvedCoords.xB[1]
                          )}${texCol(b2)} = ${texCol(resolvedCoords.x)}`,
                        ]
                  }
                  footer={
                    isBSingular ? (
                      <span className="text-rose-700 dark:text-rose-300">
                        <MathTex tex="\mathbf{b}_1, \mathbf{b}_2" /> eru línulega háðir — ekki grunnur, svo{' '}
                        <MathTex tex="\mathcal{B}" />-hnit eru ekki einkvæm.
                      </span>
                    ) : (
                      <span className="text-slate-600 dark:text-slate-300">
                        Dálkar <MathTex tex="P_{\mathcal{B}}" /> eru grunnvigrarnir{' '}
                        <MathTex tex="\mathbf{b}_1, \mathbf{b}_2" />; <MathTex tex="[\mathbf{x}]_{\mathcal{B}}" /> geymir
                        vigtirnar.
                      </span>
                    )
                  }
                />

                <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-200/70 dark:bg-slate-900 p-1">
                  <button
                    onClick={() => setCoordsPanelTab('vector')}
                    className={`rounded-md py-1.5 text-xs font-bold transition ${
                      coordsPanelTab === 'vector'
                        ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-300 shadow-2xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Hnit (<MathTex tex="\mathbf{x}" />)
                  </button>
                  <button
                    onClick={() => setCoordsPanelTab('basis')}
                    className={`rounded-md py-1.5 text-xs font-bold transition ${
                      coordsPanelTab === 'basis'
                        ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-300 shadow-2xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Grunnur <MathTex tex="\mathcal{B}" />
                  </button>
                </div>

                {coordsPanelTab === 'vector' ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        onClick={() => {
                          setXBInput([
                            Math.round(resolvedCoords.xB[0] * 4) / 4,
                            Math.round(resolvedCoords.xB[1] * 4) / 4,
                          ]);
                          setCoordMode('from_xB');
                        }}
                        className={`rounded-lg py-1.5 text-[11px] font-bold border transition ${
                          coordMode === 'from_xB'
                            ? 'bg-indigo-600 text-white border-indigo-500'
                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        Stilla <MathTex tex="[\mathbf{x}]_{\mathcal{B}}" />
                      </button>
                      <button
                        onClick={() => {
                          setXStdInput([
                            Math.round(resolvedCoords.x[0] * 2) / 2,
                            Math.round(resolvedCoords.x[1] * 2) / 2,
                          ]);
                          setCoordMode('from_x');
                        }}
                        className={`rounded-lg py-1.5 text-[11px] font-bold border transition ${
                          coordMode === 'from_x'
                            ? 'bg-indigo-600 text-white border-indigo-500'
                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        Stilla <MathTex tex="\mathbf{x}" />
                      </button>
                    </div>

                    {coordMode === 'from_xB' ? (
                      <div className="space-y-2.5">
                        <ColorSlider
                          label={<MathTex tex="c_1\text{ (skref eftir }\mathbf{b}_1\text{)}" />}
                          value={xBInput[0]}
                          min={-3}
                          max={3}
                          step={0.5}
                          accentColor={COL_C1}
                          onChange={(v) => setXBInput([v, xBInput[1]])}
                        />
                        <ColorSlider
                          label={<MathTex tex="c_2\text{ (skref eftir }\mathbf{b}_2\text{)}" />}
                          value={xBInput[1]}
                          min={-3}
                          max={3}
                          step={0.5}
                          accentColor={COL_C2}
                          onChange={(v) => setXBInput([xBInput[0], v])}
                        />
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        <ColorSlider
                          label={<MathTex tex="x_1" />}
                          value={xStdInput[0]}
                          min={-4}
                          max={4}
                          step={0.5}
                          accentColor={COL_X}
                          onChange={(v) => setXStdInput([v, xStdInput[1]])}
                        />
                        <ColorSlider
                          label={<MathTex tex="x_2" />}
                          value={xStdInput[1]}
                          min={-4}
                          max={4}
                          step={0.5}
                          accentColor={COL_X}
                          onChange={(v) => setXStdInput([xStdInput[0], v])}
                        />
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5">
                    <ColorSlider
                      label={<MathTex tex="b_{1,x}" />}
                      value={b1[0]}
                      min={-3}
                      max={3}
                      step={0.5}
                      accentColor={COL_B1}
                      onChange={(v) => {
                        setCoordsPresetId('custom');
                        setB1([v, b1[1]]);
                      }}
                    />
                    <ColorSlider
                      label={<MathTex tex="b_{1,y}" />}
                      value={b1[1]}
                      min={-3}
                      max={3}
                      step={0.5}
                      accentColor={COL_B1}
                      onChange={(v) => {
                        setCoordsPresetId('custom');
                        setB1([b1[0], v]);
                      }}
                    />
                    <ColorSlider
                      label={<MathTex tex="b_{2,x}" />}
                      value={b2[0]}
                      min={-3}
                      max={3}
                      step={0.5}
                      accentColor={COL_B2}
                      onChange={(v) => {
                        setCoordsPresetId('custom');
                        setB2([v, b2[1]]);
                      }}
                    />
                    <ColorSlider
                      label={<MathTex tex="b_{2,y}" />}
                      value={b2[1]}
                      min={-3}
                      max={3}
                      step={0.5}
                      accentColor={COL_B2}
                      onChange={(v) => {
                        setCoordsPresetId('custom');
                        setB2([b2[0], v]);
                      }}
                    />
                  </div>
                )}

                {/* Live KaTeX Equation Box */}
                <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="rounded-lg bg-white dark:bg-slate-900 p-2 border border-slate-200 dark:border-slate-800 text-xs overflow-x-auto">
                    <MathTex
                      tex={`\\underbrace{\\begin{bmatrix} ${fmtNum(
                        PB[0][0]
                      )} & ${fmtNum(PB[0][1])} \\\\ ${fmtNum(
                        PB[1][0]
                      )} & ${fmtNum(PB[1][1])} \\end{bmatrix}}_{P_{\\mathcal{B}}} \\underbrace{\\begin{bmatrix} ${fmtNum(
                        resolvedCoords.xB[0],
                        2
                      )} \\\\ ${fmtNum(
                        resolvedCoords.xB[1],
                        2
                      )} \\end{bmatrix}}_{[\\mathbf{x}]_{\\mathcal{B}}} = \\underbrace{\\begin{bmatrix} ${fmtNum(
                        resolvedCoords.x[0],
                        2
                      )} \\\\ ${fmtNum(
                        resolvedCoords.x[1],
                        2
                      )} \\end{bmatrix}}_{\\mathbf{x}}`}
                      block
                    />
                  </div>

                  {compareBasisC && (
                    <div className="space-y-1.5">
                      <p className="text-[11px] text-pink-600 dark:text-pink-400 font-semibold">
                        <MathText
                          text={`Grunnur $\\mathcal{C} = \\{(${fmtNum(
                            c1Vec[0]
                          )}, ${fmtNum(c1Vec[1])}), (${fmtNum(
                            c2Vec[0]
                          )}, ${fmtNum(c2Vec[1])})\\}$:`}
                        />
                      </p>
                      {coordTransform.P_C_from_B && resolvedCoords.xC ? (
                        <div className="rounded-lg bg-white dark:bg-slate-900 p-2 border border-slate-200 dark:border-slate-800 text-xs overflow-x-auto">
                          <MathTex
                            tex={`P_{\\mathcal{C}\\leftarrow\\mathcal{B}} = \\begin{bmatrix} ${fmtNum(
                              coordTransform.P_C_from_B[0][0],
                              2
                            )} & ${fmtNum(
                              coordTransform.P_C_from_B[0][1],
                              2
                            )} \\\\ ${fmtNum(
                              coordTransform.P_C_from_B[1][0],
                              2
                            )} & ${fmtNum(
                              coordTransform.P_C_from_B[1][1],
                              2
                            )} \\end{bmatrix}, \\; [\\mathbf{x}]_{\\mathcal{C}} = \\begin{bmatrix} ${fmtNum(
                              resolvedCoords.xC[0],
                              2
                            )} \\\\ ${fmtNum(resolvedCoords.xC[1], 2)} \\end{bmatrix}`}
                            block
                          />
                        </div>
                      ) : (
                        <p className="text-xs text-rose-500">
                          Grunnur <MathTex tex="\mathcal{C}" /> er háður.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </ModuleShell>
  );
};

export default Module3SubspacesCoords;
