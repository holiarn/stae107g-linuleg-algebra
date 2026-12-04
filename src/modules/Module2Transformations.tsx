import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Mat2,
  Mat3,
  Vec2,
  Vec3,
  det2,
  det3,
  rref,
  mulMat2Vec2,
  nullSpace2D,
  colSpace2D,
  lerpMat2,
  fmtNum,
} from '../math/linalg';
import {
  Plane2D,
  Vector2DSpec,
  Line2DSpec,
  Polygon2DSpec,
  BasisGrid2DSpec,
  DraggableHandle2D,
} from '../components/Plane2D';
import {
  Scene3D,
  Vector3DSpec,
  Segment3DSpec,
  Parallelepiped3DSpec,
} from '../components/Scene3D';
import { MathTex } from '../components/MathTex';
import { adaptGraphColor } from '../utils/graphTheme';
import { LETTER_J_VERTICES, UNIT_SQUARE_VERTICES } from '../data/shapes2D';
import { ModuleShell, ExamBridgeData } from '../components/ModuleShell';
import { ChallengeHUD, MicroChallenge } from '../components/ChallengeHUD';
import { ColorSlider } from '../components/ColorSlider';
import { LiveCalcCard, texNumP } from '../components/LiveCalcCard';
import { CompositionVisualizer } from './visualizers/CompositionVisualizer';
import { MODULE_2_QUESTIONS } from '../data/quizzes';
import { ModuleId, QuizScore } from '../hooks/useProgress';
import { Play, Pause, Grid, Box, RotateCcw, Layers } from 'lucide-react';

const COL_E1 = '#fb7185'; // Rose/Red for T(e1) / a1
const COL_E2 = '#34d399'; // Emerald for T(e2) / a2
const COL_E3 = '#38bdf8'; // Sky for a3 (3D)

const IDENTITY_2D: Mat2 = [
  [1, 0],
  [0, 1],
];

const COS45 = Math.SQRT1_2;

interface TransformPreset2D {
  id: string;
  label: string;
  tooltip: string;
  matrix: Mat2;
}

const PRESETS_2D: TransformPreset2D[] = [
  {
    id: 'reflect_x',
    label: 'Speglun (x-ás)',
    tooltip: '[[1, 0], [0, -1]] · det A = -1',
    matrix: [
      [1, 0],
      [0, -1],
    ],
  },
  {
    id: 'reflect_y',
    label: 'Speglun (y-ás)',
    tooltip: '[[-1, 0], [0, 1]] · det A = -1',
    matrix: [
      [-1, 0],
      [0, 1],
    ],
  },
  {
    id: 'shear',
    label: 'Skekking',
    tooltip: '[[1, 1.5], [0, 1]] · det A = 1',
    matrix: [
      [1, 1.5],
      [0, 1],
    ],
  },
  {
    id: 'rot45',
    label: 'Snúningur 45°',
    tooltip: 'Snúningur um 45° · det A = 1',
    matrix: [
      [COS45, -COS45],
      [COS45, COS45],
    ],
  },
  {
    id: 'stretch',
    label: 'Stríkkun',
    tooltip: '[[2, 0], [0, 0.5]] · det A = 1',
    matrix: [
      [2, 0],
      [0, 0.5],
    ],
  },
  {
    id: 'collapse_2018',
    label: 'Kollaps (2018)',
    tooltip: 'T(x,y) = (0, 2x - 4y) · det A = 0',
    matrix: [
      [0, 0],
      [2, -4],
    ],
  },
];

interface Preset3D {
  id: string;
  label: string;
  tooltip: string;
  cols: [Vec3, Vec3, Vec3];
}

const PRESETS_3D: Preset3D[] = [
  {
    id: 'id3',
    label: 'Einingarteningur (I)',
    tooltip: 'det A = 1, Rúmmál = 1',
    cols: [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ],
  },
  {
    id: 'stretch3',
    label: 'Hornalínuteygja',
    tooltip: 'a₁=(2,0,0), a₂=(0,1.5,0), a₃=(0,0,2) ⇒ V = 6',
    cols: [
      [2, 0, 0],
      [0, 1.5, 0],
      [0, 0, 2],
    ],
  },
  {
    id: 'shear3',
    label: '3D Skekking',
    tooltip: 'Rúmmál helst nákvæmlega 1',
    cols: [
      [1, 0, 0],
      [0.8, 1, 0],
      [0.6, 0.8, 1],
    ],
  },
  {
    id: 'collapse3',
    label: 'Kollaps í sléttu',
    tooltip: 'a₃ = a₁ + a₂ ⇒ det A = 0, Rúmmál = 0',
    cols: [
      [1.5, 0.5, 0],
      [0, 1.5, 1],
      [1.5, 2, 1],
    ],
  },
];

const UNIT_CUBE_SEGMENTS: Segment3DSpec[] = (() => {
  const c: Vec3[] = [
    [0, 0, 0],
    [1, 0, 0],
    [1, 1, 0],
    [0, 1, 0],
    [0, 0, 1],
    [1, 0, 1],
    [1, 1, 1],
    [0, 1, 1],
  ];
  const edges: Array<[number, number]> = [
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
  return edges.map(([i, j]) => ({
    from: c[i],
    to: c[j],
    color: '#64748b',
    dashed: true,
    lineWidth: 1.4,
  }));
})();

export interface Module2TransformationsProps {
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

export const Module2Transformations: React.FC<Module2TransformationsProps> = ({
  dark,
  completedChallenges,
  quizScore,
  onCompleteChallenge,
  onAnswerQuestion,
  onResetQuiz,
}) => {
  const [activeTab, setActiveTab] = useState<'2d' | '3d' | 'compose'>('2d');

  const [matrix, setMatrix] = useState<Mat2>([
    [1.5, 0.5],
    [0.25, 1.25],
  ]);
  const [activePreset2D, setActivePreset2D] = useState<string>('custom');
  const [interpT, setInterpT] = useState<number>(1);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  const [showTransformedGrid, setShowTransformedGrid] = useState<boolean>(true);
  const [showParallelogram, setShowParallelogram] = useState<boolean>(true);
  const [showLetterJ, setShowLetterJ] = useState<boolean>(true);

  const [cols3D, setCols3D] = useState<[Vec3, Vec3, Vec3]>(PRESETS_3D[1].cols);
  const [activePreset3D, setActivePreset3D] = useState<string>('stretch3');
  const [editColIdx, setEditColIdx] = useState<0 | 1 | 2>(0);

  const animRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isPlaying) {
      if (animRef.current !== null) cancelAnimationFrame(animRef.current);
      return;
    }

    let lastTime = performance.now();
    const durationMs = 1400;

    const step = (now: number) => {
      const dt = (now - lastTime) / durationMs;
      lastTime = now;
      setInterpT((prev) => {
        const next = prev + dt;
        if (next >= 1) {
          setIsPlaying(false);
          return 1;
        }
        return next;
      });
      animRef.current = requestAnimationFrame(step);
    };

    animRef.current = requestAnimationFrame(step);
    return () => {
      if (animRef.current !== null) cancelAnimationFrame(animRef.current);
    };
  }, [isPlaying]);

  const handleTogglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
    } else {
      if (interpT >= 0.98) setInterpT(0);
      setIsPlaying(true);
    }
  };

  const currentM = useMemo(
    () => lerpMat2(IDENTITY_2D, matrix, interpT),
    [matrix, interpT]
  );

  const detA = useMemo(() => det2(matrix), [matrix]);
  const absDetA = Math.abs(detA);
  const isSingular = absDetA < 0.05;

  const rrefInfo = useMemo(() => {
    if (!isSingular) return { rank: 2, nullity: 0 };
    const zeroCheck =
      Math.hypot(matrix[0][0], matrix[0][1], matrix[1][0], matrix[1][1]) < 0.05;
    if (zeroCheck) return { rank: 0, nullity: 2 };
    const r = rref(matrix, 0.04);
    const rk = r.rank === 2 ? 1 : r.rank;
    return { rank: rk, nullity: 2 - rk };
  }, [matrix, isSingular]);

  // Micro-challenge auto-checks
  useEffect(() => {
    if (Math.abs(detA - -2) < 0.05) {
      onCompleteChallenge('m2_c1');
    }
  }, [detA, onCompleteChallenge]);

  useEffect(() => {
    if (isSingular && rrefInfo.rank === 1 && rrefInfo.nullity === 1) {
      onCompleteChallenge('m2_c2');
    }
  }, [isSingular, rrefInfo, onCompleteChallenge]);

  useEffect(() => {
    const isHorizontalShear =
      Math.abs(matrix[0][0] - 1) < 0.05 &&
      Math.abs(matrix[1][1] - 1) < 0.05 &&
      Math.abs(matrix[1][0]) < 0.05 &&
      Math.abs(matrix[0][1]) >= 0.25;
    const isVerticalShear =
      Math.abs(matrix[0][0] - 1) < 0.05 &&
      Math.abs(matrix[1][1] - 1) < 0.05 &&
      Math.abs(matrix[0][1]) < 0.05 &&
      Math.abs(matrix[1][0]) >= 0.25;
    if (Math.abs(detA - 1) < 0.05 && (isHorizontalShear || isVerticalShear)) {
      onCompleteChallenge('m2_c3');
    }
  }, [matrix, detA, onCompleteChallenge]);

  const range2D = useMemo(() => {
    const maxEntry = Math.max(
      Math.abs(matrix[0][0]) + Math.abs(matrix[0][1]),
      Math.abs(matrix[1][0]) + Math.abs(matrix[1][1])
    );
    return maxEntry > 3.8 ? 5.5 : 4;
  }, [matrix]);

  const Te1: Vec2 = [currentM[0][0], currentM[1][0]];
  const Te2: Vec2 = [currentM[0][1], currentM[1][1]];
  const detCurrent = det2(currentM);

  const customGrids2D = useMemo<BasisGrid2DSpec[]>(() => {
    if (!showTransformedGrid) return [];
    return [
      {
        b1: Te1,
        b2: Te2,
        color: dark ? 'rgba(99, 102, 241, 0.24)' : 'rgba(79, 70, 229, 0.22)',
        lineWidth: 1,
        count: 8,
      },
    ];
  }, [showTransformedGrid, Te1, Te2, dark]);

  const polygons2D = useMemo<Polygon2DSpec[]>(() => {
    const polys: Polygon2DSpec[] = [];

    if (showParallelogram) {
      polys.push({
        vertices: UNIT_SQUARE_VERTICES,
        strokeColor: dark ? 'rgba(148, 163, 184, 0.35)' : 'rgba(100, 116, 139, 0.4)',
        strokeWidth: 1.4,
        dashed: true,
      });

      const pVerts = UNIT_SQUARE_VERTICES.map((v) => mulMat2Vec2(currentM, v));
      const isFlipped = detCurrent < -0.02;
      const isFlat = Math.abs(detCurrent) <= 0.02;
      polys.push({
        vertices: pVerts,
        fillColor: isFlat
          ? 'rgba(6, 182, 212, 0.18)'
          : isFlipped
          ? 'rgba(249, 115, 22, 0.25)'
          : 'rgba(59, 130, 246, 0.22)',
        strokeColor: isFlat ? '#06b6d4' : isFlipped ? '#f97316' : '#3b82f6',
        strokeWidth: 2,
      });
    }

    if (showLetterJ) {
      const jVerts = LETTER_J_VERTICES.map((v) => mulMat2Vec2(currentM, v));
      const isFlipped = detCurrent < -0.02;
      polys.push({
        vertices: jVerts,
        fillColor: isFlipped
          ? 'rgba(251, 146, 60, 0.72)'
          : 'rgba(129, 140, 248, 0.72)',
        strokeColor: isFlipped ? '#ea580c' : '#4f46e5',
        strokeWidth: 2,
      });
    }

    return polys;
  }, [showParallelogram, showLetterJ, currentM, detCurrent, dark]);

  const lines2D = useMemo<Line2DSpec[]>(() => {
    if (!isSingular || interpT < 0.95) return [];
    const out: Line2DSpec[] = [];

    const colBasis = colSpace2D(matrix, 0.05);
    if (colBasis.length === 1) {
      out.push({
        dir: colBasis[0],
        color: '#06b6d4',
        width: 3,
        glow: true,
        label: 'Col A',
      });
    }

    const nulBasis = nullSpace2D(matrix, 0.05);
    if (nulBasis.length === 1) {
      out.push({
        dir: nulBasis[0],
        color: '#f59e0b',
        dashed: true,
        width: 2.8,
        glow: true,
        label: 'Nul A (kremst í 0)',
      });
    }

    return out;
  }, [isSingular, interpT, matrix]);

  const vectors2D = useMemo<Vector2DSpec[]>(
    () => [
      {
        to: Te1,
        color: COL_E1,
        label: `T(e₁)`,
        width: 3,
      },
      {
        to: Te2,
        color: COL_E2,
        label: `T(e₂)`,
        width: 3,
      },
    ],
    [Te1, Te2]
  );

  // Direct 2D vector tip dragging for T(e1) and T(e2)
  const draggableHandles2D = useMemo<DraggableHandle2D[]>(
    () => [
      {
        id: 'te1',
        position: Te1,
        color: COL_E1,
        snap: 0.25,
        onDrag: ([nx, ny]) => {
          setIsPlaying(false);
          setInterpT(1);
          setActivePreset2D('custom');
          setMatrix((prev) => [
            [nx, prev[0][1]],
            [ny, prev[1][1]],
          ]);
        },
      },
      {
        id: 'te2',
        position: Te2,
        color: COL_E2,
        snap: 0.25,
        onDrag: ([nx, ny]) => {
          setIsPlaying(false);
          setInterpT(1);
          setActivePreset2D('custom');
          setMatrix((prev) => [
            [prev[0][0], nx],
            [prev[1][0], ny],
          ]);
        },
      },
    ],
    [Te1, Te2]
  );

  // 3D Calculations
  const mat3D = useMemo<Mat3>(
    () => [
      [cols3D[0][0], cols3D[1][0], cols3D[2][0]],
      [cols3D[0][1], cols3D[1][1], cols3D[2][1]],
      [cols3D[0][2], cols3D[1][2], cols3D[2][2]],
    ],
    [cols3D]
  );
  const det3DVal = useMemo(() => det3(mat3D), [mat3D]);
  const vol3D = Math.abs(det3DVal);

  const vectors3D = useMemo<Vector3DSpec[]>(
    () => [
      {
        to: cols3D[0],
        color: COL_E1,
        texLabel: '\\mathbf{a}_1',
        dragSnap: 0.25,
        dragBounds: 3,
        onDrag: (pos) => {
          setActivePreset3D('custom');
          setCols3D((prev) => [pos, prev[1], prev[2]]);
        },
      },
      {
        to: cols3D[1],
        color: COL_E2,
        texLabel: '\\mathbf{a}_2',
        dragSnap: 0.25,
        dragBounds: 3,
        onDrag: (pos) => {
          setActivePreset3D('custom');
          setCols3D((prev) => [prev[0], pos, prev[2]]);
        },
      },
      {
        to: cols3D[2],
        color: COL_E3,
        texLabel: '\\mathbf{a}_3',
        dragSnap: 0.25,
        dragBounds: 3,
        onDrag: (pos) => {
          setActivePreset3D('custom');
          setCols3D((prev) => [prev[0], prev[1], pos]);
        },
      },
    ],
    [cols3D]
  );

  const parallelepiped3D = useMemo<Parallelepiped3DSpec>(
    () => ({
      a1: cols3D[0],
      a2: cols3D[1],
      a3: cols3D[2],
      color:
        Math.abs(det3DVal) < 0.05
          ? '#06b6d4'
          : det3DVal < 0
          ? '#f97316'
          : '#6366f1',
      opacity: 0.24,
    }),
    [cols3D, det3DVal]
  );

  const handleSelectPreset2D = (p: TransformPreset2D) => {
    setActivePreset2D(p.id);
    setMatrix([
      [p.matrix[0][0], p.matrix[0][1]],
      [p.matrix[1][0], p.matrix[1][1]],
    ]);
    setInterpT(0);
    setIsPlaying(true);
  };

  const handleCell2D = (r: 0 | 1, c: 0 | 1, val: number) => {
    setActivePreset2D('custom');
    setIsPlaying(false);
    setInterpT(1);
    setMatrix((prev) => {
      const next: Mat2 = [
        [prev[0][0], prev[0][1]],
        [prev[1][0], prev[1][1]],
      ];
      next[r][c] = val;
      return next;
    });
  };

  const orientationText = isSingular
    ? 'Kramið'
    : detA > 0
    ? 'Óbreytt'
    : 'Speglað';

  const challenges: MicroChallenge[] = [
    {
      id: 'm2_c1',
      title: 'Speglun með tvöföldu flatarmáli',
      description:
        "Búðu til fylki sem speglar 'J'-inu með flatarmálsskölun $2$ ($\\det A = -2$).",
      hint: 'Dragðu $T(\\mathbf{e}_1)$ í $(-2, 0)$ og $T(\\mathbf{e}_2)$ í $(0, 1)$ (eða $T(\\mathbf{e}_1)=(2,0), T(\\mathbf{e}_2)=(0,-1)$).',
      completed: Boolean(completedChallenges['m2_c1']),
    },
    {
      id: 'm2_c2',
      title: 'Kollaps í 1D línu (Col A & Nul A)',
      description:
        'Kremdu 2D-planið niður í línu þannig að $\\det A = 0$, $\\text{rank } A = 1$ og $\\text{nullity } A = 1$.',
      hint: 'Veldu „Kollaps (2018)“ eða dragðu $T(\\mathbf{e}_2)$ þannig að hann liggi á sömu línu og $T(\\mathbf{e}_1)$.',
      completed: Boolean(completedChallenges['m2_c2']),
    },
    {
      id: 'm2_c3',
      title: 'Skekking sem varðveitir flatarmál',
      description:
        'Búðu til skekkingarfylki (shear) þar sem J-ið hallast en flatarmálið helst nákvæmlega $1$.',
      hint: 'Veldu „Skekking“ eða dragðu $T(\\mathbf{e}_1)=(1,0)$ og $T(\\mathbf{e}_2)=(k, 1)$ með $k \\neq 0$.',
      completed: Boolean(completedChallenges['m2_c3']),
    },
  ];

  const examBridge: ExamBridgeData = {
    theoremTitle:
      'Hvernig birtist þetta á lokaprófi? (Kaflar 1.8–1.9, 3.2–3.3 & 4.6)',
    theoremStatement:
      'Staðalfylki línulegrar vörpunar $T: \\mathbb{R}^n \\to \\mathbb{R}^m$ hefur dálkana $A = \\begin{bmatrix} T(\\mathbf{e}_1) & \\dots & T(\\mathbf{e}_n) \\end{bmatrix}$. Til að sanna að vörpun sé línuleg þarf að sýna **bæði** $T(\\mathbf{u} + \\mathbf{v}) = T(\\mathbf{u}) + T(\\mathbf{v})$ og $T(c\\mathbf{u}) = cT(\\mathbf{u})$ (fljótlegt gagndæmi: ef $T(\\mathbf{0}) \\neq \\mathbf{0}$ er hún EKKI línuleg!). Mundu einnig áhrif línuaðgerða á $\\det A$: línuskipti breyta formerki ($\\times -1$), margföldun einnar línu með $k$ margfaldar ákveðuna með $k$, en að leggja margfeldi einnar línu við aðra **breytir ákveðunni ekki neitt**.',
    verificationTitle: 'Eintækni vs. Átækni & Víddarsetningin á prófi',
    verificationSteps: [
      '**Eintæk (one-to-one):** $\\text{Nul } A = \\{\\mathbf{0}\\} \\iff$ vendistak í **hverjum dálki** (engar frjálsar breytur).',
      '**Átæk (onto):** $\\text{Col } A = \\mathbb{R}^m \\iff$ vendistak í **hverri línu**.',
      '**Víddarsetningin:** Athugaðu alltaf að $\\text{rank } A + \\text{nullity } A = n$ (fjöldi dálka $A$).',
    ],
    verificationFormulaTex:
      'A = \\begin{bmatrix} T(\\mathbf{e}_1) & \\cdots & T(\\mathbf{e}_n) \\end{bmatrix}, \\qquad \\text{Flatarmál/Rúmmál} = |\\det A|, \\qquad \\text{rank } A + \\text{nullity } A = n',
    examTip:
      'Gættu þín á reglunni $\\det(kA) = k^n \\det(A)$ fyrir $n \\times n$ fylki! Ef ein lína er margfölduð með $k$ margfaldast $\\det$ með $k$, en ef *allt fylkið* $A$ (allar $n$ línurnar) er margfaldað með $k$ margfaldast $\\det$ með $k^n$.',
  };

  const editColAccent =
    editColIdx === 0 ? COL_E1 : editColIdx === 1 ? COL_E2 : COL_E3;

  return (
    <ModuleShell
      moduleId="mod2"
      moduleNumber={2}
      subtitle="Sjáðu hvernig dálkar fylkis stýra lögun rúmsins, hvernig |det A| skalar flatarmál og rúmmál, og hvað verður um Col A og Nul A þegar rúm kremst saman."
      connectionText={
        'Í Módúl 1 sáum við að $A\\mathbf{x}$ er línuleg samantekt af dálkum $A$. Nú lítum við á $A$ sem **rúmfræðilegt fall**: $T(\\mathbf{x}) = A\\mathbf{x}$ tekur við vigri og skilar öðrum, og dálkar $A$ eru einmitt $T(\\mathbf{e}_i)$, myndir staðalgrunnvigranna. Ákveðan $\\det A$ mælir hversu mikið vörpunin **skalar** flatarmál/rúmmál — og $\\det A = 0$ segir að rúmið **kremjist saman**, svo $A\\mathbf{x} = \\mathbf{b}$ hefur ekki alltaf lausn.'
      }
      coreIdeaText={
        'Sérhvert $2 \\times 2$ fylki $A = \\begin{bmatrix} \\mathbf{a}_1 & \\mathbf{a}_2 \\end{bmatrix}$ lýsir **línulegri vörpun** $T(\\mathbf{x}) = A\\mathbf{x}$ þar sem dálkarnir eru einfaldlega myndir staðalgrunnvigranna, $T(\\mathbf{e}_1)$ og $T(\\mathbf{e}_2)$. Tölugildið $|\\det A|$ segir hversu mikið flatarmál (í 2D) eða rúmmál (í 3D) margfaldast: $\\det A < 0$ þýðir að **stefnu er snúið við** (speglun), en $\\det A = 0$ þýðir að rúmið kremst niður í lægri vídd ($\\text{Col } A$) og ótómt **kjarnarúm** ($\\text{Nul } A$) birtist.'
      }
      coreFormulaTex={
        'T(\\mathbf{x}) = A\\mathbf{x} = x_1 T(\\mathbf{e}_1) + x_2 T(\\mathbf{e}_2), \\qquad \\text{Skölun} = |\\det A|'
      }
      coreFormulaCaption={
        'Þegar $\\det A = 0$ kremjast allir vigrar í $\\text{Nul } A$ niður í núllpunktinn $\\mathbf{0}$.'
      }
      challenges={challenges}
      examBridge={examBridge}
      questions={MODULE_2_QUESTIONS}
      quizScore={quizScore}
      onAnswerQuestion={onAnswerQuestion}
      onResetQuiz={onResetQuiz}
    >
      <div className="space-y-3">
        {/* Compact Sub-tab + Preset Pill Bar */}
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
              <Grid className="h-3.5 w-3.5" />
              <span>2D Vörpun & Ákveða</span>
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
              <span>
                3D Rúmmál (<MathTex tex="|\det A|" />)
              </span>
            </button>
            <button
              onClick={() => setActiveTab('compose')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                activeTab === 'compose'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>
                Samsetning (<MathTex tex="AB\mathbf{x}" />)
              </span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {activeTab === 'compose'
              ? null
              : activeTab === '2d'
              ? PRESETS_2D.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => handleSelectPreset2D(p)}
                    title={p.tooltip}
                    className={`rounded-full px-2.5 py-1 text-xs font-bold border transition ${
                      activePreset2D === p.id
                        ? 'bg-indigo-600 text-white border-indigo-500'
                        : 'bg-slate-100 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-indigo-400'
                    }`}
                  >
                    {p.label}
                  </button>
                ))
              : PRESETS_3D.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => {
                      setActivePreset3D(p.id);
                      setCols3D([[...p.cols[0]], [...p.cols[1]], [...p.cols[2]]]);
                    }}
                    title={p.tooltip}
                    className={`rounded-full px-2.5 py-1 text-xs font-bold border transition ${
                      activePreset3D === p.id
                        ? 'bg-indigo-600 text-white border-indigo-500'
                        : 'bg-slate-100 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-indigo-400'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
          </div>
        </div>

        {activeTab === 'compose' ? (
          <CompositionVisualizer dark={dark} />
        ) : activeTab === '2d' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* LEFT: ChallengeHUD + 2D Canvas + Compact Metrics Strip */}
            <div className="lg:col-span-8 space-y-2.5">
              <ChallengeHUD challenges={challenges} />

              <Plane2D
                range={range2D}
                dark={dark}
                faintStandardGrid={showTransformedGrid}
                customGrids={customGrids2D}
                polygons={polygons2D}
                lines={lines2D}
                vectors={vectors2D}
                draggableHandles={draggableHandles2D}
                helperHint="Dragðu T(e₁) og T(e₂) með músinni · Shift fyrir fínstillingu"
                className="h-[395px] xl:h-[455px]"
              />

              {/* Compact Live Metrics Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 px-3 py-2">
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Ákveða <MathTex tex="\det A" />
                  </div>
                  <div
                    className={`font-mono text-sm font-extrabold ${
                      isSingular
                        ? 'text-cyan-600 dark:text-cyan-400'
                        : detA < 0
                        ? 'text-orange-600 dark:text-orange-400'
                        : 'text-blue-600 dark:text-blue-400'
                    }`}
                  >
                    {fmtNum(detA, 2)}{' '}
                    <span className="text-[11px] font-normal text-slate-500">
                      (|det| = {fmtNum(absDetA, 2)}×)
                    </span>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 px-3 py-2">
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Stefna
                  </div>
                  <div
                    className={`text-xs font-extrabold mt-0.5 ${
                      orientationText === 'Speglað'
                        ? 'text-orange-600 dark:text-orange-400'
                        : orientationText === 'Kramið'
                        ? 'text-cyan-600 dark:text-cyan-400'
                        : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {orientationText}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 px-3 py-2">
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Víddarsetningin
                  </div>
                  <div className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400 mt-0.5">
                    rank {rrefInfo.rank} + nullity {rrefInfo.nullity} = 2
                  </div>
                </div>

                <div
                  className={`rounded-xl border px-3 py-2 ${
                    !isSingular
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                      : 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300'
                  }`}
                >
                  <div className="text-[11px] font-semibold opacity-80">
                    Eintæk / Átæk / Andhv.
                  </div>
                  <div className="text-xs font-extrabold mt-0.5">
                    {!isSingular ? 'Já ✓ (Gagntæk)' : 'Nei ✗ (Kramið)'}
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT: Compact Matrix & Animation Controls */}
            <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-3.5 space-y-3.5 max-h-[620px] overflow-y-auto">
              {/* Matrix Readout & Reset */}
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  Fylki vörpunar <MathTex tex="A" />
                </span>
                <button
                  onClick={() => {
                    setMatrix([
                      [1, 0],
                      [0, 1],
                    ]);
                    setInterpT(1);
                    setIsPlaying(false);
                    setActivePreset2D('custom');
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>
                    Endurstilla í <MathTex tex="I" />
                  </span>
                </button>
              </div>

              <div className="rounded-lg bg-white dark:bg-slate-900 py-2 px-3 border border-slate-200 dark:border-slate-800 text-center">
                <MathTex
                  tex={`A = \\begin{bmatrix} ${fmtNum(
                    matrix[0][0],
                    2
                  )} & ${fmtNum(matrix[0][1], 2)} \\\\ ${fmtNum(
                    matrix[1][0],
                    2
                  )} & ${fmtNum(matrix[1][1], 2)} \\end{bmatrix}`}
                />
              </div>

              <LiveCalcCard
                caption="Ákveða 2×2 fylkis (flatarmálsskölun):"
                lines={[
                  `\\det A = a_{11}a_{22} - a_{12}a_{21}`,
                  `= ${texNumP(matrix[0][0])}\\cdot${texNumP(matrix[1][1])} - ${texNumP(
                    matrix[0][1]
                  )}\\cdot${texNumP(matrix[1][0])} = ${fmtNum(detA, 3)}`,
                ]}
                footer={
                  <span
                    className={
                      isSingular
                        ? 'text-cyan-700 dark:text-cyan-300'
                        : detA < 0
                        ? 'text-orange-700 dark:text-orange-300'
                        : 'text-slate-600 dark:text-slate-300'
                    }
                  >
                    {isSingular
                      ? 'det A = 0: rúmið kremst saman — A er ekki andhverfanlegt.'
                      : `Flatarmál margfaldast með |det A| = ${fmtNum(absDetA, 3)}${
                          detA < 0 ? ' og stefnu er snúið við (speglun).' : '.'
                        }`}
                  </span>
                }
              />

              {/* Color-Coded Matrix Sliders */}
              <div className="grid grid-cols-2 gap-3">
                <ColorSlider
                  label={<MathTex tex="a_{11}\;(T(\mathbf{e}_1)_x)" />}
                  value={matrix[0][0]}
                  min={-4}
                  max={4}
                  step={0.25}
                  accentColor={COL_E1}
                  onChange={(v) => handleCell2D(0, 0, v)}
                />
                <ColorSlider
                  label={<MathTex tex="a_{12}\;(T(\mathbf{e}_2)_x)" />}
                  value={matrix[0][1]}
                  min={-4}
                  max={4}
                  step={0.25}
                  accentColor={COL_E2}
                  onChange={(v) => handleCell2D(0, 1, v)}
                />
                <ColorSlider
                  label={<MathTex tex="a_{21}\;(T(\mathbf{e}_1)_y)" />}
                  value={matrix[1][0]}
                  min={-4}
                  max={4}
                  step={0.25}
                  accentColor={COL_E1}
                  onChange={(v) => handleCell2D(1, 0, v)}
                />
                <ColorSlider
                  label={<MathTex tex="a_{22}\;(T(\mathbf{e}_2)_y)" />}
                  value={matrix[1][1]}
                  min={-4}
                  max={4}
                  step={0.25}
                  accentColor={COL_E2}
                  onChange={(v) => handleCell2D(1, 1, v)}
                />
              </div>

              {/* Animation Controls */}
              <div className="pt-2.5 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleTogglePlay}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-500 transition shrink-0"
                  >
                    {isPlaying ? (
                      <>
                        <Pause className="h-3.5 w-3.5" />
                        <span>Hlé</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5" />
                        <span>Spila hreyfingu</span>
                      </>
                    )}
                  </button>
                  <div className="flex-1">
                    <ColorSlider
                      label={<MathTex tex="t" />}
                      value={interpT}
                      min={0}
                      max={1}
                      step={0.01}
                      accentColor="#6366f1"
                      onChange={(v) => {
                        setIsPlaying(false);
                        setInterpT(v);
                      }}
                    />
                  </div>
                </div>

                {/* Compact Layer Toggles */}
                <div className="flex flex-wrap gap-x-3 gap-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={showTransformedGrid}
                      onChange={(e) => setShowTransformedGrid(e.target.checked)}
                      className="rounded accent-indigo-500"
                    />
                    <span>Afmynduð grind</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={showParallelogram}
                      onChange={(e) => setShowParallelogram(e.target.checked)}
                      className="rounded accent-indigo-500"
                    />
                    <span>Samhliðungur</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={showLetterJ}
                      onChange={(e) => setShowLetterJ(e.target.checked)}
                      className="rounded accent-indigo-500"
                    />
                    <span>Stafurinn „J“</span>
                  </label>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* TAB B: 3D PARALLELEPIPED VOLUME */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-8 space-y-2.5">
              <Scene3D
                dark={dark}
                axisLength={3.5}
                cameraPosition={[5.4, 4.2, 5.4]}
                vectors={vectors3D}
                segments={UNIT_CUBE_SEGMENTS}
                parallelepiped={parallelepiped3D}
                className="h-[420px] xl:h-[470px]"
              />

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 px-3 py-2">
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Rúmmál <MathTex tex="|\det A|" />
                  </div>
                  <div className="font-mono text-base font-extrabold text-indigo-600 dark:text-indigo-400">
                    {fmtNum(vol3D, 2)}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 px-3 py-2">
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Ákveða <MathTex tex="\det A" />
                  </div>
                  <div className="font-mono text-base font-extrabold text-slate-900 dark:text-white">
                    {fmtNum(det3DVal, 2)}
                  </div>
                </div>
                <div className="col-span-2 sm:col-span-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 px-3 py-2">
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Einingarteningur
                  </div>
                  <div className="text-xs font-bold text-slate-700 dark:text-slate-300 mt-0.5">
                    Grá brotalína (<MathTex tex="V = 1" />)
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-3.5 space-y-3.5 max-h-[620px] overflow-y-auto">
              <div className="rounded-lg bg-white dark:bg-slate-900 p-2.5 border border-slate-200 dark:border-slate-800 text-center text-xs overflow-x-auto">
                <MathTex
                  tex={`A = \\begin{bmatrix} ${fmtNum(
                    mat3D[0][0]
                  )} & ${fmtNum(mat3D[0][1])} & ${fmtNum(
                    mat3D[0][2]
                  )} \\\\ ${fmtNum(mat3D[1][0])} & ${fmtNum(
                    mat3D[1][1]
                  )} & ${fmtNum(mat3D[1][2])} \\\\ ${fmtNum(
                    mat3D[2][0]
                  )} & ${fmtNum(mat3D[2][1])} & ${fmtNum(
                    mat3D[2][2]
                  )} \\end{bmatrix}`}
                  block
                />
              </div>

              <LiveCalcCard
                caption="Þáttaliðun eftir fyrstu línu (rúmmálsskölun):"
                lines={[
                  `\\det A = a_{11}C_{11} + a_{12}C_{12} + a_{13}C_{13}`,
                  `= ${texNumP(mat3D[0][0])}\\big(${texNumP(mat3D[1][1])}\\cdot${texNumP(
                    mat3D[2][2]
                  )} - ${texNumP(mat3D[1][2])}\\cdot${texNumP(mat3D[2][1])}\\big)`,
                  `\\;- ${texNumP(mat3D[0][1])}\\big(${texNumP(mat3D[1][0])}\\cdot${texNumP(
                    mat3D[2][2]
                  )} - ${texNumP(mat3D[1][2])}\\cdot${texNumP(mat3D[2][0])}\\big)`,
                  `\\;+ ${texNumP(mat3D[0][2])}\\big(${texNumP(mat3D[1][0])}\\cdot${texNumP(
                    mat3D[2][1]
                  )} - ${texNumP(mat3D[1][1])}\\cdot${texNumP(mat3D[2][0])}\\big)`,
                  `= ${fmtNum(det3DVal, 3)}`,
                ]}
                footer={
                  <span className="text-slate-600 dark:text-slate-300">
                    {Math.abs(det3DVal) < 0.05
                      ? 'det A = 0: samsíðungurinn er flatur — dálkarnir eru línulega háðir.'
                      : `Rúmmál samsíðungsins = |det A| = ${fmtNum(vol3D, 3)}`}
                  </span>
                }
              />

              <span className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                Stilla dálkvigra (eða dragðu örvaroddana í 3D):
              </span>

              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    [0, '\\mathbf{a}_1', COL_E1],
                    [1, '\\mathbf{a}_2', COL_E2],
                    [2, '\\mathbf{a}_3', COL_E3],
                  ] as const
                ).map(([idx, tex, color]) => (
                  <button
                    key={idx}
                    onClick={() => setEditColIdx(idx)}
                    className={`rounded-lg py-1.5 text-xs font-bold border transition ${
                      editColIdx === idx
                        ? 'bg-white dark:bg-slate-800 border-indigo-500'
                        : 'border-slate-200 dark:border-slate-800 opacity-75'
                    }`}
                    style={{ color: adaptGraphColor(color, dark) }}
                  >
                    <MathTex tex={tex} />
                  </button>
                ))}
              </div>

              {([0, 1, 2] as const).map((rIdx) => (
                <ColorSlider
                  key={rIdx}
                  label={
                    <span>
                      <MathTex tex={`a_{${editColIdx + 1},${rIdx + 1}}`} />{' '}
                      <span className="text-slate-400">
                        (<MathTex tex={`x_${rIdx + 1}`} />)
                      </span>
                    </span>
                  }
                  value={cols3D[editColIdx][rIdx]}
                  min={-2.5}
                  max={2.5}
                  step={0.25}
                  accentColor={editColAccent}
                  onChange={(v) => {
                    setActivePreset3D('custom');
                    setCols3D((prev) => {
                      const next: [Vec3, Vec3, Vec3] = [
                        [...prev[0]],
                        [...prev[1]],
                        [...prev[2]],
                      ];
                      next[editColIdx][rIdx] = v;
                      return next;
                    });
                  }}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </ModuleShell>
  );
};

export default Module2Transformations;
