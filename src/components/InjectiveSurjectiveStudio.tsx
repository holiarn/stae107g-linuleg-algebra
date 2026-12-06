import React, { useState, useMemo } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowLeftRight,
  CheckCircle2,
  GitCompareArrows,
  Shapes,
  Grid3x3,
  HelpCircle,
  Lightbulb,
  RotateCcw,
  Check,
  X,
  ChevronDown,
  ChevronUp,
  BookOpen,
  Sparkles,
} from 'lucide-react';
import {
  Vec2,
  Vec3,
  Mat2,
  mulMat2Vec2,
  add3,
  scale3,
  fmtNum,
} from '../math/linalg';
import {
  Plane2D,
  Vector2DSpec,
  Line2DSpec,
  Segment2DSpec,
  Point2DSpec,
  Polygon2DSpec,
  DraggableHandle2D,
} from './Plane2D';
import {
  Scene3D,
  Vector3DSpec,
  Plane3DSpec,
  Line3DSpec,
  Point3DSpec,
} from './Scene3D';
import { ColorSlider } from './ColorSlider';
import { MathTex, MathText } from './MathTex';
import { getGraphPalette, adaptGraphColor } from '../utils/graphTheme';
import { QuizScore } from '../hooks/useProgress';

// ==========================================
// Pure Analyzers & Data (Exported for Verification)
// ==========================================

export interface DiscreteMapPreset {
  id: string;
  label: string;
  domainCount: number;
  codomainCount: number;
  targets: number[];
}

export const DISCRETE_PRESETS: DiscreteMapPreset[] = [
  {
    id: 'inj_only',
    label: 'Eintæk (en ekki átæk)',
    domainCount: 3,
    codomainCount: 4,
    targets: [0, 2, 3],
  },
  {
    id: 'surj_only',
    label: 'Átæk (en ekki eintæk)',
    domainCount: 4,
    codomainCount: 3,
    targets: [0, 1, 1, 2],
  },
  {
    id: 'bij',
    label: 'Gagntæk (bæði!)',
    domainCount: 3,
    codomainCount: 3,
    targets: [1, 2, 0],
  },
  {
    id: 'neither',
    label: 'Hvorki eintæk né átæk',
    domainCount: 3,
    codomainCount: 3,
    targets: [0, 0, 2],
  },
];

export interface DiscreteMapAnalysis {
  inCounts: number[];
  collisions: number[];
  uncovered: number[];
  injective: boolean;
  surjective: boolean;
  bijective: boolean;
}

export function analyzeDiscreteMap(
  domainCount: number,
  codomainCount: number,
  targets: number[]
): DiscreteMapAnalysis {
  const inCounts = new Array<number>(codomainCount).fill(0);
  for (let i = 0; i < domainCount; i++) {
    const t = targets[i];
    if (typeof t === 'number' && t >= 0 && t < codomainCount) {
      inCounts[t]++;
    }
  }
  const collisions: number[] = [];
  const uncovered: number[] = [];
  for (let j = 0; j < codomainCount; j++) {
    if (inCounts[j] > 1) collisions.push(j);
    if (inCounts[j] === 0) uncovered.push(j);
  }
  const injective = collisions.length === 0;
  const surjective = uncovered.length === 0;
  return {
    inCounts,
    collisions,
    uncovered,
    injective,
    surjective,
    bijective: injective && surjective,
  };
}

export type EchelonCellKind = 'pivot' | 'star' | 'zero';

export interface PivotPatternAnalysis {
  m: number;
  n: number;
  r: number;
  grid: EchelonCellKind[][];
  injective: boolean;
  surjective: boolean;
  bijective: boolean;
  freeCount: number;
  zeroRowCount: number;
}

export function analyzePivotPattern(
  m: number,
  n: number,
  rawR: number
): PivotPatternAnalysis {
  const maxR = Math.min(m, n);
  const r = Math.max(0, Math.min(maxR, Math.round(rawR)));
  const grid: EchelonCellKind[][] = [];
  for (let row = 0; row < m; row++) {
    const line: EchelonCellKind[] = [];
    for (let col = 0; col < n; col++) {
      if (row < r && col === row) {
        line.push('pivot');
      } else if (row < r && col > row) {
        line.push('star');
      } else {
        line.push('zero');
      }
    }
    grid.push(line);
  }
  const injective = r === n;
  const surjective = r === m;
  return {
    m,
    n,
    r,
    grid,
    injective,
    surjective,
    bijective: injective && surjective,
    freeCount: n - r,
    zeroRowCount: m - r,
  };
}

export interface InjSurjDrillQuestion {
  id: string;
  sourceTag: string;
  prompt: string;
  formulaTex?: string;
  options: [string, string, string, string];
  correctIndex: number;
  hints: [string, string];
  explanation: string;
}

const DRILL_OPTIONS: [string, string, string, string] = [
  'Eintæk (ekki átæk)',
  'Átæk (ekki eintæk)',
  'Gagntæk (bæði)',
  'Hvorki né',
];

export const INJ_SURJ_DRILL_QUESTIONS: InjSurjDrillQuestion[] = [
  {
    id: 'is_q1',
    sourceTag: 'Fyrirlestur 5',
    prompt:
      'Skoðum línulegu vörpunina $T: \\mathbb{R}^2 \\to \\mathbb{R}^1$ sem skilgreind er með $T(x_1, x_2) = x_1$. Hvað á við um $T$?',
    formulaTex: 'A = \\begin{bmatrix} 1 & 0 \\end{bmatrix}',
    options: DRILL_OPTIONS,
    correctIndex: 1,
    hints: [
      'Berðu saman vídd formengis ($n=2$) og bakmengis ($m=1$). Geta báðir dálkarnir haft vendistak?',
      'Hvaða vigrar lenda í $0$ (t.d. $(0, 5)$)? Og geturðu fengið hvaða rauntölu $b \\in \\mathbb{R}$ sem er út?',
    ],
    explanation:
      'Fylkið $[1 \\; 0]$ hefur $1$ vendistak í $1$ línu (því er myndmengið allt $\\mathbb{R}^1$ og $T$ er **átæk**), en $2.$ dálkur er frjáls ($x_2$ fellur niður í $0$, t.d. $T(0,5)=T(0,0)=0$), svo $T$ er **ekki eintæk**.',
  },
  {
    id: 'is_q2',
    sourceTag: 'Fyrirlestur 5',
    prompt:
      'Skoðum línulegu vörpunina $T: \\mathbb{R}^1 \\to \\mathbb{R}^2$ sem skilgreind er með $T(x) = (x, x)$. Hvað á við um $T$?',
    formulaTex: 'A = \\begin{bmatrix} 1 \\\\ 1 \\end{bmatrix}',
    options: DRILL_OPTIONS,
    correctIndex: 0,
    hints: [
      'Myndmengið er línan $y = x$ inni í $\\mathbb{R}^2$. Þekur ein lína alla sléttuna?',
      'Athugaðu kjarna $T$: ef $T(x) = (0, 0)$, hvað verður $x$ að vera?',
    ],
    explanation:
      'Ef $T(x) = (x, x) = (0, 0)$ fæst strax $x = 0$ (eini dálkurinn hefur vendistak), svo $T$ er **eintæk**. Hins vegar lendir t.d. $(1, 0) \\in \\mathbb{R}^2$ utan línunnar $y = x$, svo $T$ er **ekki átæk**.',
  },
  {
    id: 'is_q3',
    sourceTag: 'Fyrirlestur 5',
    prompt:
      'Vörpun $T: \\mathbb{R}^3 \\to \\mathbb{R}^2$ hefur fylki á tröppuforminu hér að neðan. Hvað á við um $T$?',
    formulaTex: 'U = \\begin{bmatrix} 1 & * & * \\\\ 0 & 1 & * \\end{bmatrix}',
    options: DRILL_OPTIONS,
    correctIndex: 1,
    hints: [
      'Teldu vendistökin ($r = 2$) og berðu saman við fjölda lína ($m = 2$) og fjölda dálka ($n = 3$).',
      'Er vendistak í sérhverri línu? Er vendistak í sérhverjum dálki?',
    ],
    explanation:
      'Þar sem $r = 2 = m$ er vendistak í báðum línum (myndvídd $= 2$, svo $T$ er **átæk** á $\\mathbb{R}^2$). En $n = 3 > 2$ svo 3. dálkur er án vendistaks og kjarninn er $1$-víður (**ekki eintæk**).',
  },
  {
    id: 'is_q4',
    sourceTag: 'Fyrirlestur 5',
    prompt:
      'Vörpun $T: \\mathbb{R}^2 \\to \\mathbb{R}^3$ hefur fylki á tröppuforminu hér að neðan. Hvað á við um $T$?',
    formulaTex: 'U = \\begin{bmatrix} 1 & * \\\\ 0 & 1 \\\\ 0 & 0 \\end{bmatrix}',
    options: DRILL_OPTIONS,
    correctIndex: 0,
    hints: [
      'Teldu vendistökin ($r = 2$) og skoðaðu sérstaklega neðstu línuna og hvort allir dálkar hafi vendistak.',
      'Hér er $m = 3 > n = 2$: getur vörpun úr $\\mathbb{R}^2$ þakið allt $\\mathbb{R}^3$?',
    ],
    explanation:
      'Báðir dálkarnir $n = 2$ hafa vendistak (engin frjáls breyta, $\\text{Nul } A = \\{\\mathbf{0}\\}$), svo $T$ er **eintæk**. Þriðja línan hefur hins vegar ekkert vendistak ($\\text{rank } = 2 < 3$), svo $T$ er **ekki átæk**.',
  },
  {
    id: 'is_q5',
    sourceTag: 'Fyrirlestur 12',
    prompt:
      'Látum $T: \\mathbb{R}^2 \\to \\mathbb{R}^2$ hafa staðalfylkið $A$ hér að neðan. Hvað á við um $T$?',
    formulaTex: 'A = \\begin{bmatrix} 1/2 & 1/2 \\\\ 1/2 & 1/2 \\end{bmatrix}',
    options: DRILL_OPTIONS,
    correctIndex: 3,
    hints: [
      'Skoðaðu fylkið $A$: önnur lína er nákvæmlega eins og fyrsta línan! Hvað þýðir það fyrir $\\text{rank } A$ og $\\det A$?',
      'Hér er $m = n = 2$: mundu Setningu 7.4 um tengsl eintækni, átækni og $\\det A$ fyrir ferningafylki.',
    ],
    explanation:
      'Önnur lína er eins og sú fyrsta svo $\\text{rank } A = 1 < 2$ (og $\\det A = 0$). Hér gildir $A(1, -1)^T = (0, 0)^T$ (**ekki eintæk**) og allar myndir liggja á línunni $y = x$ (**ekki átæk**). Semsagt **hvorki né**!',
  },
  {
    id: 'is_q6',
    sourceTag: 'Setning 7.5',
    prompt:
      'Látum $T: \\mathbb{R}^3 \\to \\mathbb{R}^3$ vera línulega vörpun með staðalfylki $A$ sem uppfyllir $\\det A = -5$. Hvað á við um $T$?',
    formulaTex: 'T: \\mathbb{R}^3 \\to \\mathbb{R}^3, \\qquad \\det A = -5 \\neq 0',
    options: DRILL_OPTIONS,
    correctIndex: 2,
    hints: [
      'Hér er $A$ ferningafylki ($3 \\times 3$) og $\\det A \\neq 0$. Hvað segir Langa setningin (Setning 7.5) um fjölda vendistaka?',
      'Þegar $r = m = n = 3$ hefur bæði hver lína og hver dálkur vendistak!',
    ],
    explanation:
      'Þar sem $\\det A = -5 \\neq 0$ er $A$ andhverfanlegt ($3 \\times 3$ með $3$ vendistökum). Þá er vendistak bæði í öllum dálkum (eintæk) og öllum línum (átæk), svo $T$ er **gagntæk** (andhverfanleg)!',
  },
];

// ==========================================
// Helper UI Sub-Components
// ==========================================

type StudioTab = 'arrows' | 'geometry' | 'pivots' | 'drill';
type GeomPresetId = 'proj_x' | 'ws4_bijections' | 'squash_3_2' | 'embed_2_3' | 'zero_map';

interface StatusBadgeProps {
  label: string;
  ok: boolean;
}

const StatusBadge: React.FC<StatusBadgeProps> = ({ label, ok }) => (
  <span
    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ${
      ok
        ? 'border-emerald-500/45 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200'
        : 'border-rose-500/45 bg-rose-500/15 text-rose-800 dark:text-rose-200'
    }`}
  >
    {ok ? (
      <Check className="h-3.5 w-3.5 text-emerald-500" />
    ) : (
      <X className="h-3.5 w-3.5 text-rose-500" />
    )}
    <span>{label}</span>
  </span>
);

interface DrillQuestionCardProps {
  q: InjSurjDrillQuestion;
  index: number;
  selectedIdx: number | undefined;
  onSelect: (idx: number) => void;
}

const DrillQuestionCard: React.FC<DrillQuestionCardProps> = ({
  q,
  index,
  selectedIdx,
  onSelect,
}) => {
  const [hintsShown, setHintsShown] = useState<0 | 1 | 2>(0);
  const answered = selectedIdx !== undefined;
  const isCorrect = selectedIdx === q.correctIndex;

  return (
    <div
      className={`rounded-2xl border p-4 sm:p-5 space-y-3.5 transition ${
        answered
          ? isCorrect
            ? 'border-emerald-500/45 bg-emerald-500/[0.04]'
            : 'border-rose-500/45 bg-rose-500/[0.04]'
          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/85'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-violet-600 text-xs font-bold text-white">
            {index + 1}
          </span>
          <span className="rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
            {q.sourceTag}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setHintsShown((h) => (h < 2 ? ((h + 1) as 0 | 1 | 2) : h))}
          disabled={hintsShown >= 2}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[11px] font-bold transition ${
            hintsShown >= 2
              ? 'border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800/40 text-slate-400 cursor-default'
              : 'border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300 hover:bg-amber-500/20'
          }`}
        >
          <Lightbulb className="h-3.5 w-3.5 text-amber-500" />
          <span>Fá vísbendingu ({hintsShown}/2)</span>
        </button>
      </div>

      <p className="text-sm sm:text-base font-medium leading-relaxed text-slate-900 dark:text-slate-100">
        <MathText text={q.prompt} />
      </p>

      {q.formulaTex && (
        <div className="rounded-xl bg-slate-50 dark:bg-slate-950/90 border border-slate-200 dark:border-slate-800 px-3 py-2 text-center overflow-x-auto">
          <MathTex tex={q.formulaTex} block />
        </div>
      )}

      {hintsShown > 0 && (
        <div className="space-y-1.5">
          {q.hints.slice(0, hintsShown).map((h, i) => (
            <div
              key={i}
              className="rounded-xl border border-amber-500/30 bg-amber-500/[0.07] px-3 py-2 text-xs leading-relaxed text-slate-800 dark:text-slate-200"
            >
              <span className="font-bold text-amber-700 dark:text-amber-300">
                Vísbending {i + 1}:{' '}
              </span>
              <MathText text={h} />
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {q.options.map((opt, idx) => {
          const isPicked = selectedIdx === idx;
          const isRightOpt = idx === q.correctIndex;
          let cls =
            'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-violet-400 text-slate-800 dark:text-slate-200';
          if (answered) {
            if (isRightOpt) {
              cls =
                'border-emerald-500 bg-emerald-500/15 text-emerald-900 dark:text-emerald-200 font-bold';
            } else if (isPicked) {
              cls =
                'border-rose-500 bg-rose-500/15 text-rose-900 dark:text-rose-200 font-semibold';
            } else {
              cls =
                'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 text-slate-400';
            }
          }
          return (
            <button
              key={opt}
              type="button"
              onClick={() => onSelect(idx)}
              className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs sm:text-sm font-medium transition ${cls}`}
            >
              <span>{opt}</span>
              {answered && isRightOpt && (
                <Check className="h-4 w-4 shrink-0 text-emerald-500" />
              )}
              {answered && isPicked && !isRightOpt && (
                <X className="h-4 w-4 shrink-0 text-rose-500" />
              )}
            </button>
          );
        })}
      </div>

      {answered && (
        <div
          className={`rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed ${
            isCorrect
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-950 dark:text-emerald-200'
              : 'border-rose-500/40 bg-rose-500/10 text-rose-950 dark:text-rose-200'
          }`}
        >
          <MathText text={q.explanation} />
        </div>
      )}
    </div>
  );
};

// ==========================================
// Main InjectiveSurjectiveStudio Component
// ==========================================

export interface InjectiveSurjectiveStudioProps {
  dark: boolean;
  drillScore: QuizScore;
  onAnswerDrill: (
    questionId: string,
    selectedIdx: number,
    allQuestions: Array<{ id: string; correctIndex: number }>
  ) => void;
  onResetDrill: () => void;
}

export const InjectiveSurjectiveStudio: React.FC<InjectiveSurjectiveStudioProps> = ({
  dark,
  drillScore,
  onAnswerDrill,
  onResetDrill,
}) => {
  const pal = getGraphPalette(dark);
  const [activeTab, setActiveTab] = useState<StudioTab>('arrows');

  // ---- Tab 1 State: Arrow Diagram ----
  const [discretePresetId, setDiscretePresetId] = useState<string>('inj_only');
  const [domainCount, setDomainCount] = useState<number>(3);
  const [codomainCount, setCodomainCount] = useState<number>(4);
  const [targets, setTargets] = useState<number[]>([0, 2, 3]);
  const [selectedDomainDot, setSelectedDomainDot] = useState<number | null>(null);
  const [invertArrows, setInvertArrows] = useState<boolean>(false);

  const discreteAnalysis = useMemo(
    () => analyzeDiscreteMap(domainCount, codomainCount, targets),
    [domainCount, codomainCount, targets]
  );

  const handleSelectDiscretePreset = (p: DiscreteMapPreset) => {
    setDiscretePresetId(p.id);
    setDomainCount(p.domainCount);
    setCodomainCount(p.codomainCount);
    setTargets([...p.targets]);
    setSelectedDomainDot(null);
    setInvertArrows(false);
  };

  // ---- Tab 2 State: Geometry (2D & 3D) ----
  const [geomPresetId, setGeomPresetId] = useState<GeomPresetId>('proj_x');
  const [ws4Kind, setWs4Kind] = useState<'reflect' | 'shear'>('reflect');
  const [x2d, setX2d] = useState<Vec2>([1.5, 2]);
  const [squashT, setSquashT] = useState<number>(0);

  const geomSpec = useMemo(() => {
    switch (geomPresetId) {
      case 'proj_x':
        return {
          title: 'Ofanvarp á x-ás (2×2)',
          domainSpace: '\\mathbb{R}^2',
          codomainSpace: '\\mathbb{R}^2',
          matTex: 'A = \\begin{bmatrix} 1 & 0 \\\\ 0 & 0 \\end{bmatrix}',
          injective: false,
          surjective: false,
          bijective: false,
          rank: 1,
          nullity: 1,
          nulTex: '\\text{Nul } A = \\text{Span}\\{(0,1)^T\\} \\;\\text{(y-ásinn)}',
          colTex: '\\text{Col } A = \\text{Span}\\{(1,0)^T\\} \\;\\text{(x-ásinn)}',
          summary:
            'Heil lóðrétt lína (x₁ fast) þjappast í sama punktinn (x₁, 0) á x-ásnum (ekki eintæk!), og enginn punktur með y ≠ 0 næst nokkurn tímann (ekki átæk!).',
        };
      case 'ws4_bijections':
        return {
          title:
            ws4Kind === 'reflect'
              ? 'Vinnustofa 4: Speglun um y-ás (2×2)'
              : 'Vinnustofa 4: Lárétt skekking (2×2)',
          domainSpace: '\\mathbb{R}^2',
          codomainSpace: '\\mathbb{R}^2',
          matTex:
            ws4Kind === 'reflect'
              ? 'M_1 = \\begin{bmatrix} -1 & 0 \\\\ 0 & 1 \\end{bmatrix}, \\quad \\det M_1 = -1'
              : 'M_2 = \\begin{bmatrix} 1 & 2 \\\\ 0 & 1 \\end{bmatrix}, \\quad \\det M_2 = 1',
          injective: true,
          surjective: true,
          bijective: true,
          rank: 2,
          nullity: 0,
          nulTex: '\\text{Nul } M = \\{\\mathbf{0}\\}',
          colTex: '\\text{Col } M = \\mathbb{R}^2',
          summary:
            'Vegna þess að det ≠ 0 varðveitist 2D flatarmálið (±1 sinnum upphaflega flatarmálið). Ekkert fellur saman og öll sléttan þekst: fullkomlega gagntæk vörpun með andhverfu!',
        };
      case 'squash_3_2':
        return {
          title: 'Kremja 3D niður í 2D (2×3)',
          domainSpace: '\\mathbb{R}^3',
          codomainSpace: '\\mathbb{R}^2',
          matTex: 'A = \\begin{bmatrix} 1 & 0 & 1 \\\\ 0 & 1 & 1 \\end{bmatrix}',
          injective: false,
          surjective: true,
          bijective: false,
          rank: 2,
          nullity: 1,
          nulTex: '\\text{Nul } A = \\text{Span}\\{(-1,-1,1)^T\\}',
          colTex: '\\text{Col } A = \\mathbb{R}^2 \\;\\text{(allt bakmengið!)}',
          summary:
            'Myndmengið þekur alla sléttuna ℝ² (átæk ✓), en heil 1D trefjalína í ℝ³ (t.d. x + t(-1,-1,1)) klemmist saman í nákvæmlega sama punktinn Ax í ℝ² (ekki eintæk ✗)!',
        };
      case 'embed_2_3':
        return {
          title: 'Setja 2D sléttu inn í 3D (3×2)',
          domainSpace: '\\mathbb{R}^2',
          codomainSpace: '\\mathbb{R}^3',
          matTex: 'A = \\begin{bmatrix} 1 & 0 \\\\ 0 & 1 \\\\ 1 & 1 \\end{bmatrix}',
          injective: true,
          surjective: false,
          bijective: false,
          rank: 2,
          nullity: 0,
          nulTex: '\\text{Nul } A = \\{\\mathbf{0}\\}',
          colTex: '\\text{Col } A = \\text{Span}\\{(1,0,1)^T, (0,1,1)^T\\}',
          summary:
            'Engir tveir punktar í ℝ² rekast saman í ℝ³ (eintæk ✓), en myndin fyllir aðeins flata 2D sléttu inni í 3D rúminu — punktur eins og (0, 0, 2.5) lendir út undan (ekki átæk ✗)!',
        };
      case 'zero_map':
        return {
          title: 'Núllvörpunin (2×2)',
          domainSpace: '\\mathbb{R}^2',
          codomainSpace: '\\mathbb{R}^2',
          matTex: 'O = \\begin{bmatrix} 0 & 0 \\\\ 0 & 0 \\end{bmatrix}',
          injective: false,
          surjective: false,
          bijective: false,
          rank: 0,
          nullity: 2,
          nulTex: '\\text{Nul } O = \\mathbb{R}^2',
          colTex: '\\text{Col } O = \\{\\mathbf{0}\\}',
          summary:
            'Sérhver vigur í ℝ² hrynur ofan í upphafspunktinn (0, 0). Gríðarlegir árekstrar (ekki eintæk ✗) og allt annað en (0, 0) er óaðgengilegt (ekki átæk ✗).',
        };
    }
  }, [geomPresetId, ws4Kind]);

  // 2D visual helpers for presets proj_x, ws4_bijections, zero_map
  const geom2D = useMemo(() => {
    const lines: Line2DSpec[] = [];
    const segments: Segment2DSpec[] = [];
    const vectors: Vector2DSpec[] = [];
    const points: Point2DSpec[] = [];
    const polygons: Polygon2DSpec[] = [];
    const grids: Array<{ b1: Vec2; b2: Vec2; color: string; lineWidth?: number; count?: number }> = [];

    if (geomPresetId === 'proj_x') {
      const projPt: Vec2 = [x2d[0], 0];
      lines.push(
        { dir: [1, 0], color: pal.secondary, width: 2.5, label: 'Col A (x-ás)' },
        { dir: [0, 1], color: pal.error, dashed: true, width: 2, label: 'Nul A (y-ás)' },
        {
          dir: [0, 1],
          through: [x2d[0], 0],
          color: pal.tertiary,
          dashed: true,
          width: 1.6,
        }
      );
      segments.push({ from: x2d, to: projPt, color: pal.dashed, dashed: true, width: 2 });
      vectors.push(
        { to: x2d, color: pal.primary, label: 'x', width: 2.8 },
        { to: projPt, color: pal.target, label: 'Ax = (x₁,0)', width: 3.3, glow: true }
      );
      points.push(
        { pos: [x2d[0], -1.5], color: pal.tertiary, radius: 4.5, label: 'Lendir líka í Ax!' },
        { pos: [1, 2], color: pal.error, radius: 5.5, label: '(1,2) Út undan!' }
      );
    } else if (geomPresetId === 'ws4_bijections') {
      const M: Mat2 =
        ws4Kind === 'reflect'
          ? [
              [-1, 0],
              [0, 1],
            ]
          : [
              [1, 2],
              [0, 1],
            ];
      const c1: Vec2 = [M[0][0], M[1][0]];
      const c2: Vec2 = [M[0][1], M[1][1]];
      const mx = mulMat2Vec2(M, x2d);
      grids.push({
        b1: c1,
        b2: c2,
        color: adaptGraphColor(pal.secondary, dark),
        lineWidth: 1,
        count: 8,
      });
      polygons.push({
        vertices: [
          [0, 0],
          c1,
          [c1[0] + c2[0], c1[1] + c2[1]],
          c2,
        ],
        fillColor: dark ? 'rgba(52,211,153,0.18)' : 'rgba(5,150,105,0.18)',
        strokeColor: pal.secondary,
        strokeWidth: 2,
      });
      segments.push({ from: x2d, to: mx, color: pal.dashed, dashed: true, width: 1.6 });
      vectors.push(
        { to: x2d, color: pal.primary, label: 'x', width: 2.8 },
        { to: mx, color: pal.target, label: 'Mx', width: 3.3, glow: true }
      );
    } else if (geomPresetId === 'zero_map') {
      vectors.push(
        { to: x2d, color: pal.primary, label: 'x', width: 2.6 },
        { to: [2, 1], color: pal.tertiary, label: 'v', dashed: true, width: 2.2 },
        { to: [-1.5, 2], color: pal.secondary, label: 'w', dashed: true, width: 2.2 }
      );
      points.push(
        { pos: [0, 0], color: pal.target, radius: 7, label: 'Ox = Ov = Ow = (0,0)' },
        { pos: [2, -1], color: pal.error, radius: 5, label: '(2,-1) Út undan!' }
      );
    }

    const handles: DraggableHandle2D[] = [
      {
        id: 'geom_x2d',
        position: x2d,
        color: pal.primary,
        snap: 0.25,
        onDrag: setX2d,
      },
    ];
    return { lines, segments, vectors, points, polygons, grids, handles };
  }, [geomPresetId, ws4Kind, x2d, pal, dark]);

  // 3D<->2D visuals for presets 3 & 4
  const squash3DPos = useMemo<Vec3>(
    () => add3([1.5, 0.5, 0], scale3([-1, -1, 1], squashT)),
    [squashT]
  );
  const embedImage3D = useMemo<Vec3>(
    () => [x2d[0], x2d[1], x2d[0] + x2d[1]],
    [x2d]
  );

  // ---- Tab 3 State: Pivot Matrix Analyzer ----
  const [pivotM, setPivotM] = useState<number>(3);
  const [pivotN, setPivotN] = useState<number>(4);
  const [pivotR, setPivotR] = useState<number>(3);
  const [infNoteOpen, setInfNoteOpen] = useState<boolean>(false);

  const pivotAnalysis = useMemo(
    () => analyzePivotPattern(pivotM, pivotN, pivotR),
    [pivotM, pivotN, pivotR]
  );

  const tabs: Array<{ id: StudioTab; label: string; icon: React.FC<{ className?: string }>; badge?: string; done?: boolean }> = [
    { id: 'arrows', label: '1. Örvamynd (Grunnhugmyndin)', icon: GitCompareArrows },
    { id: 'geometry', label: '2. Rúmfræði (2D & 3D)', icon: Shapes },
    { id: 'pivots', label: '3. Vendistök & Prófsniðmát', icon: Grid3x3 },
    {
      id: 'drill',
      label: '4. Hraðþjálfun (6 prófspurningar)',
      icon: HelpCircle,
      badge: `${drillScore.correct}/6`,
      done: drillScore.correct === 6,
    },
  ];

  const goTabIndex = (delta: number) => {
    const order: StudioTab[] = ['arrows', 'geometry', 'pivots', 'drill'];
    const idx = order.indexOf(activeTab);
    const next = order[idx + delta];
    if (next) {
      setActiveTab(next);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1680px] px-4 sm:px-6 py-5 space-y-5">
      {/* Header + 4-Step Segmented Stepper */}
      <header className="space-y-3 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1 rounded-md bg-violet-500/15 px-2.5 py-0.5 text-[11px] font-bold text-violet-700 dark:text-violet-300 border border-violet-500/30">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Aukaefni · Fyrirlestrar 5, 7, 12 &amp; Vinnustofa 4</span>
          </span>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Eintæk, Átæk &amp; Gagntæk föll
          </h1>
        </div>

        <nav
          aria-label="Skref í Aukaefni"
          className="grid w-full grid-cols-2 lg:grid-cols-4 gap-1 rounded-xl bg-slate-200/80 dark:bg-slate-900 border border-slate-300/70 dark:border-slate-800 p-1"
        >
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`inline-flex min-w-0 items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-bold transition ${
                  active
                    ? 'bg-white dark:bg-slate-800 text-violet-700 dark:text-violet-300 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {t.done ? (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                ) : (
                  <Icon
                    className={`h-3.5 w-3.5 shrink-0 ${
                      active ? 'text-violet-500' : 'opacity-70'
                    }`}
                  />
                )}
                <span className="truncate">{t.label}</span>
                {t.badge && (
                  <span
                    className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-mono font-bold leading-none ${
                      t.done
                        ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                        : 'bg-slate-300/70 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {t.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </header>

      {/* ==========================================
          TAB 1: ARROW DIAGRAM (FUNDAMENTAL INTUITION)
         ========================================== */}
      {activeTab === 'arrows' && (
        <div className="space-y-4">
          {/* Case Pills & Invert Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {DISCRETE_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSelectDiscretePreset(p)}
                  className={`rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                    discretePresetId === p.id
                      ? 'bg-violet-600 text-white border-violet-500 shadow-xs'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-violet-400'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setInvertArrows((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-xs font-bold transition ${
                invertArrows
                  ? 'bg-amber-500 text-white border-amber-500 shadow-xs'
                  : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-violet-400'
              }`}
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
              <span>Snúa örvum við (T⁻¹)</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* Interactive Set-Mapping SVG */}
            <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/85 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  {selectedDomainDot !== null
                    ? `Smelltu á stak y_j í bakmengi til að beina x_${selectedDomainDot + 1} þangað`
                    : 'Smelltu á punkt í formengi (X) og síðan í bakmengi (Y) til að breyta örvunum!'}
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <StatusBadge label="Eintæk" ok={discreteAnalysis.injective} />
                  <StatusBadge label="Átæk" ok={discreteAnalysis.surjective} />
                  <StatusBadge label="Gagntæk" ok={discreteAnalysis.bijective} />
                </div>
              </div>

              <svg
                viewBox="0 0 560 320"
                className="w-full h-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/80 select-none"
                role="img"
                aria-label="Örvamynd milli formengis X og bakmengis Y"
              >
                <defs>
                  <marker id="arrClean" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
                    <path d="M0,0 L8,4 L0,8 z" fill={pal.primary} />
                  </marker>
                  <marker id="arrBiject" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
                    <path d="M0,0 L8,4 L0,8 z" fill={pal.secondary} />
                  </marker>
                  <marker id="arrCrash" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
                    <path d="M0,0 L8,4 L0,8 z" fill={pal.error} />
                  </marker>
                </defs>

                {/* Formengi X oval */}
                <ellipse
                  cx="135"
                  cy="168"
                  rx="78"
                  ry="122"
                  fill={dark ? 'rgba(56, 189, 248, 0.08)' : 'rgba(2, 132, 199, 0.08)'}
                  stroke={pal.primary}
                  strokeWidth="1.8"
                />
                <text
                  x="135"
                  y="32"
                  textAnchor="middle"
                  fontSize="13"
                  fontWeight="800"
                  fill={pal.primary}
                >
                  Formengi (X)
                </text>

                {/* Bakmengi Y oval */}
                <ellipse
                  cx="415"
                  cy="168"
                  rx="78"
                  ry="122"
                  fill={dark ? 'rgba(167, 139, 250, 0.08)' : 'rgba(124, 58, 237, 0.08)'}
                  stroke={pal.tertiary}
                  strokeWidth="1.8"
                />
                <text
                  x="415"
                  y="32"
                  textAnchor="middle"
                  fontSize="13"
                  fontWeight="800"
                  fill={pal.tertiary}
                >
                  Bakmengi (Y)
                </text>

                {/* Mapping Arrows */}
                {Array.from({ length: domainCount }).map((_, i) => {
                  const j = targets[i];
                  if (j === undefined) return null;
                  const yX = 76 + ((i + 0.5) * 184) / domainCount;
                  const yY = 76 + ((j + 0.5) * 184) / codomainCount;
                  const isCrash = discreteAnalysis.inCounts[j] > 1;
                  const isBij = discreteAnalysis.bijective;

                  const x1 = invertArrows ? 395 : 155;
                  const y1 = invertArrows ? yY : yX;
                  const x2 = invertArrows ? 155 : 395;
                  const y2 = invertArrows ? yX : yY;
                  const ctrlX = 275;
                  const ctrlY = (y1 + y2) / 2 + (i % 2 === 0 ? -12 : 12);

                  return (
                    <path
                      key={`arr-${i}`}
                      d={`M ${x1} ${y1} Q ${ctrlX} ${ctrlY} ${x2} ${y2}`}
                      fill="none"
                      stroke={isCrash ? pal.error : isBij ? pal.secondary : pal.primary}
                      strokeWidth={isCrash || isBij ? 2.6 : 2.2}
                      strokeDasharray={invertArrows && !isBij ? '6 4' : undefined}
                      markerEnd={
                        isCrash
                          ? 'url(#arrCrash)'
                          : isBij
                          ? 'url(#arrBiject)'
                          : 'url(#arrClean)'
                      }
                    />
                  );
                })}

                {/* Domain Dots (X) */}
                {Array.from({ length: domainCount }).map((_, i) => {
                  const cy = 76 + ((i + 0.5) * 184) / domainCount;
                  const selected = selectedDomainDot === i;
                  return (
                    <g
                      key={`dom-${i}`}
                      onClick={() => setSelectedDomainDot(selected ? null : i)}
                      className="cursor-pointer"
                    >
                      <circle
                        cx="135"
                        cy={cy}
                        r={selected ? 16 : 13}
                        fill={selected ? pal.target : pal.primary}
                        stroke={dark ? '#0f172a' : '#ffffff'}
                        strokeWidth="2.5"
                      />
                      <text
                        x="135"
                        y={cy + 4}
                        textAnchor="middle"
                        fontSize="11.5"
                        fontWeight="800"
                        fill="#ffffff"
                      >
                        x{i + 1}
                      </text>
                    </g>
                  );
                })}

                {/* Codomain Dots (Y) */}
                {Array.from({ length: codomainCount }).map((_, j) => {
                  const cy = 76 + ((j + 0.5) * 184) / codomainCount;
                  const cnt = discreteAnalysis.inCounts[j];
                  const isCrash = cnt > 1;
                  const isUncovered = cnt === 0;
                  const fill = isCrash
                    ? pal.error
                    : isUncovered
                    ? pal.target
                    : pal.secondary;

                  return (
                    <g
                      key={`cod-${j}`}
                      onClick={() => {
                        if (selectedDomainDot !== null) {
                          setDiscretePresetId('custom');
                          setTargets((prev) => {
                            const next = [...prev];
                            next[selectedDomainDot] = j;
                            return next;
                          });
                          setSelectedDomainDot(null);
                        }
                      }}
                      className={selectedDomainDot !== null ? 'cursor-pointer' : 'cursor-default'}
                    >
                      <circle
                        cx="415"
                        cy={cy}
                        r={selectedDomainDot !== null ? 15 : 13}
                        fill={fill}
                        stroke={
                          selectedDomainDot !== null
                            ? pal.target
                            : dark
                            ? '#0f172a'
                            : '#ffffff'
                        }
                        strokeWidth="2.5"
                      />
                      <text
                        x="415"
                        y={cy + 4}
                        textAnchor="middle"
                        fontSize="11.5"
                        fontWeight="800"
                        fill="#ffffff"
                      >
                        y{j + 1}
                      </text>

                      {isCrash && (
                        <g transform={`translate(436, ${cy - 10})`}>
                          <rect
                            width="74"
                            height="20"
                            rx="6"
                            fill={dark ? 'rgba(244,63,94,0.2)' : 'rgba(225,29,72,0.12)'}
                            stroke={pal.error}
                            strokeWidth="1"
                          />
                          <text
                            x="37"
                            y="13.5"
                            textAnchor="middle"
                            fontSize="10"
                            fontWeight="800"
                            fill={pal.error}
                          >
                            Árekstur!
                          </text>
                        </g>
                      )}

                      {isUncovered && (
                        <g transform={`translate(436, ${cy - 10})`}>
                          <rect
                            width="74"
                            height="20"
                            rx="6"
                            fill={dark ? 'rgba(251,191,36,0.18)' : 'rgba(217,119,6,0.12)'}
                            stroke={pal.target}
                            strokeWidth="1"
                          />
                          <text
                            x="37"
                            y="13.5"
                            textAnchor="middle"
                            fontSize="10"
                            fontWeight="800"
                            fill={pal.target}
                          >
                            Út undan!
                          </text>
                        </g>
                      )}
                    </g>
                  );
                })}
              </svg>

              {invertArrows && (
                <div
                  className={`rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed ${
                    discreteAnalysis.bijective
                      ? 'border-emerald-500/45 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200'
                      : 'border-rose-500/45 bg-rose-500/10 text-rose-900 dark:text-rose-200'
                  }`}
                >
                  {discreteAnalysis.bijective ? (
                    <MathText text="**T⁻¹ er gilt fall!** Þar sem $T$ er bæði eintæk og átæk á sérhvert $y_j$ nákvæmlega einn forystuuppruna $x_i = T^{-1}(y_j)$." />
                  ) : (
                    <span>
                      <strong>T⁻¹ er EKKI fall!</strong>{' '}
                      {!discreteAnalysis.injective &&
                        'Árekstrarpunkturinn fær fleiri en eina ör til baka (ekki ótvírætt gildi!). '}
                      {!discreteAnalysis.surjective &&
                        'Punkturinn sem var út undan hefur enga ör til baka (óskilgreint gildi!).'}
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* 3 Summary Cards */}
            <div className="lg:col-span-5 space-y-3">
              <div
                className={`rounded-2xl border p-4 space-y-1.5 transition ${
                  discreteAnalysis.injective
                    ? 'border-emerald-500/45 bg-emerald-500/[0.06]'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80'
                }`}
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    Eintæk (1-á-1 / Injective)
                  </h3>
                  <StatusBadge label={discreteAnalysis.injective ? 'Já ✓' : 'Nei ✗'} ok={discreteAnalysis.injective} />
                </div>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  Engir árekstrar — mismunandi inntök lenda aldrei á sama stað.
                </p>
                <MathTex tex="T(\mathbf{u}) = T(\mathbf{v}) \implies \mathbf{u} = \mathbf{v}" block />
              </div>

              <div
                className={`rounded-2xl border p-4 space-y-1.5 transition ${
                  discreteAnalysis.surjective
                    ? 'border-emerald-500/45 bg-emerald-500/[0.06]'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80'
                }`}
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    Átæk (Yfir / Surjective)
                  </h3>
                  <StatusBadge label={discreteAnalysis.surjective ? 'Já ✓' : 'Nei ✗'} ok={discreteAnalysis.surjective} />
                </div>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  Allt bakmengið þakið — ekkert úttak verður út undan.
                </p>
                <MathTex tex="\forall \mathbf{b} \in Y,\; \exists \mathbf{x} \in X : T(\mathbf{x}) = \mathbf{b}" block />
              </div>

              <div
                className={`rounded-2xl border p-4 space-y-1.5 transition ${
                  discreteAnalysis.bijective
                    ? 'border-emerald-500/45 bg-emerald-500/[0.08]'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80'
                }`}
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    Gagntæk (Bijective)
                  </h3>
                  <StatusBadge label={discreteAnalysis.bijective ? 'Já ✓' : 'Nei ✗'} ok={discreteAnalysis.bijective} />
                </div>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  <MathText text="Fullkomin pörun — bæði eintæk og átæk, og hefur því andhverfu $T^{-1}$." />
                </p>
                <MathTex tex="T^{-1} : Y \to X \text{ til } \iff T \text{ gagntæk}" block />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==========================================
          TAB 2: GEOMETRIC SQUISHING VS COVERING (2D & 3D)
         ========================================== */}
      {activeTab === 'geometry' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  ['proj_x', 'Ofanvarp á x-ás (2×2)'],
                  ['ws4_bijections', 'Vinnustofa 4: Speglun & Skekking (2×2)'],
                  ['squash_3_2', 'Kremja 3D niður í 2D (2×3)'],
                  ['embed_2_3', 'Setja 2D sléttu inn í 3D (3×2)'],
                  ['zero_map', 'Núllvörpunin (2×2)'],
                ] as const
              ).map(([id, lbl]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setGeomPresetId(id)}
                  className={`rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                    geomPresetId === id
                      ? 'bg-violet-600 text-white border-violet-500 shadow-xs'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-violet-400'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>

            {geomPresetId === 'ws4_bijections' && (
              <div className="inline-flex rounded-lg bg-slate-200/80 dark:bg-slate-900 p-0.5 border border-slate-300/70 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setWs4Kind('reflect')}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition ${
                    ws4Kind === 'reflect'
                      ? 'bg-white dark:bg-slate-800 text-violet-700 dark:text-violet-300 shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Speglun (M₁)
                </button>
                <button
                  type="button"
                  onClick={() => setWs4Kind('shear')}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition ${
                    ws4Kind === 'shear'
                      ? 'bg-white dark:bg-slate-800 text-violet-700 dark:text-violet-300 shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Skekking (M₂)
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* Left Canvas Area */}
            <div className="lg:col-span-8 space-y-2.5">
              {geomPresetId === 'squash_3_2' ? (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <div className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                        Formengi <MathTex tex="\mathbb{R}^3" /> (Trefjalína í <MathTex tex="\text{Nul } A" />)
                      </div>
                      <Scene3D
                        dark={dark}
                        height={350}
                        axisLength={3.2}
                        cameraPosition={[4.2, 3.2, 4.2]}
                        lines={[
                          {
                            dir: [-1, -1, 1],
                            span: 2.5,
                            color: pal.error,
                            dashed: true,
                            texLabel: '\\text{Nul } A',
                          } satisfies Line3DSpec,
                          {
                            dir: [-1, -1, 1],
                            through: [1.5, 0.5, 0],
                            span: 2.2,
                            color: pal.tertiary,
                            dashed: true,
                          } satisfies Line3DSpec,
                        ]}
                        vectors={[
                          {
                            to: squash3DPos,
                            color: pal.primary,
                            texLabel: '\\mathbf{x}(t)',
                          } satisfies Vector3DSpec,
                        ]}
                      />
                    </div>

                    <div className="space-y-1">
                      <div className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                        Bakmengi <MathTex tex="\mathbb{R}^2" /> (Allt <MathTex tex="\mathbb{R}^2" /> þakið, en <MathTex tex="A\mathbf{x}(t)" /> haggast ekki!)
                      </div>
                      <Plane2D
                        range={3.2}
                        height={350}
                        dark={dark}
                        polygons={[
                          {
                            vertices: [
                              [-3, -3],
                              [3, -3],
                              [3, 3],
                              [-3, 3],
                            ],
                            fillColor: dark
                              ? 'rgba(52,211,153,0.08)'
                              : 'rgba(5,150,105,0.08)',
                            strokeColor: pal.secondary,
                            strokeWidth: 1,
                          },
                        ]}
                        vectors={[
                          { to: [1, 0], color: pal.secondary, label: 'a₁', width: 2.2 },
                          { to: [0, 1], color: pal.secondary, label: 'a₂', width: 2.2 },
                          {
                            to: [1.5, 0.5],
                            color: pal.target,
                            label: 'Ax(t) = (1.5, 0.5)',
                            width: 3.4,
                            glow: true,
                          },
                        ]}
                      />
                    </div>
                  </div>

                  <ColorSlider
                    label={
                      <span>
                        Færa <MathTex tex="\mathbf{x}(t)" /> eftir trefju <MathTex tex="\mathbf{x}_0 + t(-1,-1,1)" /> í 3D
                      </span>
                    }
                    value={squashT}
                    min={-1.5}
                    max={1.5}
                    step={0.1}
                    accentColor={pal.primary}
                    displayValue={`t = ${fmtNum(squashT, 1)}`}
                    onChange={setSquashT}
                  />
                </div>
              ) : geomPresetId === 'embed_2_3' ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <div className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                      Formengi <MathTex tex="\mathbb{R}^2" /> (Dragðu inntakið <MathTex tex="\mathbf{x}" />)
                    </div>
                    <Plane2D
                      range={3.2}
                      height={360}
                      dark={dark}
                      vectors={[
                        { to: x2d, color: pal.primary, label: 'x', width: 3, glow: true },
                      ]}
                      draggableHandles={geom2D.handles}
                      helperHint="Dragðu x í ℝ²"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                      Bakmengi <MathTex tex="\mathbb{R}^3" /> (Aðeins 2D sléttan <MathTex tex="\text{Col } A" /> næst!)
                    </div>
                    <Scene3D
                      dark={dark}
                      height={360}
                      axisLength={4}
                      cameraPosition={[5.2, 3.8, 5.2]}
                      planes={[
                        {
                          u: [1, 0, 1],
                          v: [0, 1, 1],
                          size: 3,
                          color: pal.secondary,
                          opacity: 0.24,
                          texLabel: '\\text{Col } A',
                        } satisfies Plane3DSpec,
                      ]}
                      vectors={[
                        {
                          to: embedImage3D,
                          color: pal.target,
                          texLabel: 'A\\mathbf{x}',
                        } satisfies Vector3DSpec,
                      ]}
                      points={[
                        {
                          pos: [0, 0, 2.5],
                          color: pal.error,
                          radius: 0.13,
                          texLabel: '(0,0,2.5) \\notin \\text{Col } A',
                        } satisfies Point3DSpec,
                      ]}
                    />
                  </div>
                </div>
              ) : (
                <Plane2D
                  range={4}
                  dark={dark}
                  faintStandardGrid={geomPresetId === 'ws4_bijections'}
                  customGrids={geom2D.grids}
                  lines={geom2D.lines}
                  segments={geom2D.segments}
                  polygons={geom2D.polygons}
                  vectors={geom2D.vectors}
                  points={geom2D.points}
                  draggableHandles={geom2D.handles}
                  helperHint="Dragðu x = (x₁, x₂) með músinni til að kanna vörpunina · Shift fyrir fínstillingu"
                  className="h-[395px] xl:h-[445px]"
                />
              )}
            </div>

            {/* Right Live Math Summary Panel */}
            <div className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/85 p-4 space-y-3.5">
              <div className="space-y-1.5">
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  {geomSpec.title}
                </h3>
                <div className="text-xs text-slate-600 dark:text-slate-400">
                  <MathTex tex={`T : ${geomSpec.domainSpace} \\longrightarrow ${geomSpec.codomainSpace}`} />
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  <StatusBadge label="Eintæk" ok={geomSpec.injective} />
                  <StatusBadge label="Átæk" ok={geomSpec.surjective} />
                  <StatusBadge label="Gagntæk" ok={geomSpec.bijective} />
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/80 p-3 text-center overflow-x-auto">
                <MathTex tex={geomSpec.matTex} block />
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 px-3 py-2">
                  <span className="text-[11px] text-slate-500 block">rank A</span>
                  <strong className="font-mono text-sm text-indigo-600 dark:text-indigo-400">
                    {geomSpec.rank}
                  </strong>
                </div>
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 px-3 py-2">
                  <span className="text-[11px] text-slate-500 block">nullity A</span>
                  <strong className="font-mono text-sm text-amber-600 dark:text-amber-400">
                    {geomSpec.nullity}
                  </strong>
                </div>
              </div>

              <div className="space-y-1.5 text-xs overflow-x-auto">
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 px-3 py-2">
                  <MathTex tex={geomSpec.nulTex} />
                </div>
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 px-3 py-2">
                  <MathTex tex={geomSpec.colTex} />
                </div>
              </div>

              <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300 pt-1 border-t border-slate-200 dark:border-slate-800">
                {geomSpec.summary}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ==========================================
          TAB 3: PIVOT MATRIX ANALYZER & EXAM TEMPLATES
         ========================================== */}
      {activeTab === 'pivots' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Left: Interactive m x n Echelon Matrix & Live Checks */}
          <div className="lg:col-span-7 space-y-4">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/85 p-4 sm:p-5 space-y-4">
              {/* Dimension Selectors */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <span className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                    Línur m (bakmengi ℝᵐ)
                  </span>
                  <div className="flex gap-1">
                    {[2, 3, 4].map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => {
                          setPivotM(m);
                          setPivotR(Math.min(m, pivotN));
                        }}
                        className={`flex-1 rounded-lg py-1.5 text-xs font-bold border transition ${
                          pivotM === m
                            ? 'bg-violet-600 text-white border-violet-500'
                            : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        m = {m}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                    Dálkar n (formengi ℝⁿ)
                  </span>
                  <div className="flex gap-1">
                    {[2, 3, 4].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => {
                          setPivotN(n);
                          setPivotR(Math.min(pivotM, n));
                        }}
                        className={`flex-1 rounded-lg py-1.5 text-xs font-bold border transition ${
                          pivotN === n
                            ? 'bg-violet-600 text-white border-violet-500'
                            : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        n = {n}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                    Vendistök r = rank A
                  </span>
                  <div className="flex gap-1">
                    {Array.from({ length: Math.min(pivotM, pivotN) + 1 }).map((_, r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setPivotR(r)}
                        className={`flex-1 rounded-lg py-1.5 text-xs font-bold border transition ${
                          pivotAnalysis.r === r
                            ? 'bg-emerald-600 text-white border-emerald-500'
                            : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Matrix Visualization */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 p-4 space-y-2.5 overflow-x-auto">
                <div className="flex items-center justify-between text-xs font-bold text-slate-600 dark:text-slate-300">
                  <span>
                    Tröppuform <MathTex tex={`T : \\mathbb{R}^{${pivotN}} \\to \\mathbb{R}^{${pivotM}}`} />
                  </span>
                  <div className="flex gap-1.5">
                    <StatusBadge label="Eintæk" ok={pivotAnalysis.injective} />
                    <StatusBadge label="Átæk" ok={pivotAnalysis.surjective} />
                    <StatusBadge label="Gagntæk" ok={pivotAnalysis.bijective} />
                  </div>
                </div>

                {/* Column Pivot Indicators */}
                <div
                  className="grid gap-1.5 text-center text-[10px] font-bold"
                  style={{ gridTemplateColumns: `repeat(${pivotN}, minmax(48px, 1fr)) 84px` }}
                >
                  {Array.from({ length: pivotN }).map((_, c) => {
                    const hasPivot = c < pivotAnalysis.r;
                    return (
                      <div
                        key={`ch-${c}`}
                        className={`rounded py-0.5 ${
                          hasPivot
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                        }`}
                      >
                        {hasPivot ? '✓ Vendi' : 'Frjáls'}
                      </div>
                    );
                  })}
                  <div className="text-slate-400 py-0.5">Lína:</div>
                </div>

                {/* Matrix Cells */}
                <div className="space-y-1.5">
                  {pivotAnalysis.grid.map((row, rIdx) => {
                    const rowHasPivot = rIdx < pivotAnalysis.r;
                    return (
                      <div
                        key={`row-${rIdx}`}
                        className="grid gap-1.5 items-center font-mono text-xs text-center"
                        style={{ gridTemplateColumns: `repeat(${pivotN}, minmax(48px, 1fr)) 84px` }}
                      >
                        {row.map((cell, cIdx) => (
                          <div
                            key={`c-${rIdx}-${cIdx}`}
                            className={`rounded-lg border py-2 font-extrabold ${
                              cell === 'pivot'
                                ? 'border-indigo-500 bg-indigo-600 text-white shadow-sm shadow-indigo-500/30'
                                : cell === 'star'
                                ? 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                                : 'border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-slate-900/40 text-slate-400'
                            }`}
                          >
                            {cell === 'pivot' ? '■' : cell === 'star' ? '*' : '0'}
                          </div>
                        ))}
                        <div
                          className={`rounded-md py-1 text-[10px] font-sans font-bold ${
                            rowHasPivot
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                          }`}
                        >
                          {rowHasPivot ? '✓ Vendistak' : '0-lína'}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Column & Row Checks */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div
                  className={`rounded-xl border p-3.5 space-y-1 ${
                    pivotAnalysis.injective
                      ? 'border-emerald-500/45 bg-emerald-500/10'
                      : 'border-rose-500/45 bg-rose-500/10'
                  }`}
                >
                  <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                    Dálka-tékk (Eintækni): Vendistak í öllum {pivotN} dálkum?
                  </div>
                  <p className="text-xs text-slate-700 dark:text-slate-200">
                    {pivotAnalysis.injective ? (
                      <MathText
                        text={`**Já ✓** (${pivotAnalysis.r} af ${pivotN}) $\\iff \\text{Nul } A = \\{\\mathbf{0}\\} \\iff$ dálkar línulega óháðir.`}
                      />
                    ) : (
                      <MathText
                        text={`**Nei ✗** (${pivotAnalysis.r} af ${pivotN}) — ${pivotAnalysis.freeCount} frjálsar breytur $\\implies \\text{Nul } A \\neq \\{\\mathbf{0}\\}$.`}
                      />
                    )}
                  </p>
                </div>

                <div
                  className={`rounded-xl border p-3.5 space-y-1 ${
                    pivotAnalysis.surjective
                      ? 'border-emerald-500/45 bg-emerald-500/10'
                      : 'border-rose-500/45 bg-rose-500/10'
                  }`}
                >
                  <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                    Línu-tékk (Átækni): Vendistak í öllum {pivotM} línum?
                  </div>
                  <p className="text-xs text-slate-700 dark:text-slate-200">
                    {pivotAnalysis.surjective ? (
                      <MathText
                        text={`**Já ✓** (${pivotAnalysis.r} af ${pivotM}) $\\iff \\text{Col } A = \\mathbb{R}^{${pivotM}} \\iff$ dálkar spanna $\\mathbb{R}^{${pivotM}}$.`}
                      />
                    ) : (
                      <MathText
                        text={`**Nei ✗** (${pivotAnalysis.r} af ${pivotM}) — ${pivotAnalysis.zeroRowCount} núlllína hindrar fulla þekju í $\\mathbb{R}^{${pivotM}}$.`}
                      />
                    )}
                  </p>
                </div>
              </div>

              {/* Dimension Shortcut Banner */}
              <div className="rounded-xl border border-indigo-500/35 bg-indigo-500/10 px-4 py-3 text-xs sm:text-sm font-bold text-indigo-900 dark:text-indigo-200">
                {pivotN > pivotM ? (
                  <MathText
                    text={`Víddarregla ($n = ${pivotN} > m = ${pivotM}$): **Breitt fylki: getur ALDREI verið eintæk!** (Ekki nóg pláss fyrir ${pivotN} vendistök í ${pivotM} línum.)`}
                  />
                ) : pivotM > pivotN ? (
                  <MathText
                    text={`Víddarregla ($m = ${pivotM} > n = ${pivotN}$): **Hátt fylki: getur ALDREI verið átæk!** (Að hámarki ${pivotN} vendistök geta ekki þakið allar ${pivotM} línurnar.)`}
                  />
                ) : (
                  <MathText
                    text={`Víddarregla ($m = n = ${pivotN}$): **Ferningsfylki (Setning 7.4):** eintæk $\\iff$ átæk $\\iff \\det A \\neq 0$!`}
                  />
                )}
              </div>
            </div>
          </div>

          {/* Right: Exam Wording Cheat-Card + Infinite-Dim Exception */}
          <div className="lg:col-span-5 space-y-3">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/85 p-4 sm:p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-extrabold text-violet-700 dark:text-violet-300">
                <BookOpen className="h-4 w-4" />
                <span>Hvernig rökstyð ég þetta á prófi?</span>
              </div>

              <div className="space-y-2.5 text-xs leading-relaxed">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 p-3 space-y-1">
                  <div className="font-extrabold text-slate-900 dark:text-white">
                    Setning 5.4 — Átækni &amp; Spann
                  </div>
                  <p className="text-slate-700 dark:text-slate-300">
                    <MathText text="$T(\\mathbf{x}) = A\\mathbf{x}$ er **átæk** $\\iff$ dálkar $A$ **spanna** $\\mathbb{R}^m$ $\\iff$ vendistak í **sérhverri línu** $A$ ($\\text{rank } A = m$)." />
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 p-3 space-y-1">
                  <div className="font-extrabold text-slate-900 dark:text-white">
                    Setning 5.5 &amp; 12.3 — Eintækni &amp; Kjarni
                  </div>
                  <p className="text-slate-700 dark:text-slate-300">
                    <MathText text="$T$ er **eintæk** $\\iff \\ker T = \\{\\mathbf{0}\\}$ ($A\\mathbf{x}=\\mathbf{0}$ hefur aðeins núlllausnina) $\\iff$ dálkar $A$ eru **línulega óháðir** $\\iff$ vendistak í **sérhverjum dálki**." />
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 p-3 space-y-1">
                  <div className="font-extrabold text-slate-900 dark:text-white">
                    Setning 7.4 — Ferningsfylki ($n \\times n$)
                  </div>
                  <p className="text-slate-700 dark:text-slate-300">
                    <MathText text="Þegar $\\dim V = \\dim W = n < \\infty$ gildir: **eintæk $\\iff$ átæk $\\iff$ gagntæk $\\iff \\det A \\neq 0$**!" />
                  </p>
                </div>
              </div>

              {/* Collapsible Infinite-Dimensional Exception (Fyrirlestur 12) */}
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setInfNoteOpen((o) => !o)}
                  className="w-full flex items-center justify-between rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-xs font-bold text-amber-800 dark:text-amber-300 hover:bg-amber-500/15 transition"
                >
                  <span>Skemmtileg undantekning (Fyrirlestur 12 · ∞-vídd)</span>
                  {infNoteOpen ? (
                    <ChevronUp className="h-4 w-4" />
                  ) : (
                    <ChevronDown className="h-4 w-4" />
                  )}
                </button>
                {infNoteOpen && (
                  <div className="mt-2 rounded-xl border border-amber-500/25 bg-slate-50 dark:bg-slate-950/70 p-3 text-xs leading-relaxed text-slate-700 dark:text-slate-300 space-y-1.5">
                    <p>
                      <MathText text="Í endanlegri vídd ($V \\to V$) er eintæk $\\iff$ átæk. En í **óendanlega víða** margliðurúminu $\\mathcal{P}$ allra margliða gildir það ekki!" />
                    </p>
                    <p>
                      <MathText text="Látum $D^2: \\mathcal{P} \\to \\mathcal{P}$ vera tvöfalda deildun ($p \\mapsto p''$). Hún er **átæk** (sérhver margliða á sér tvöfalt stofnfall í $\\mathcal{P}$), en **ekki eintæk** því $\\ker D^2 = \\{a + bx\\} \\neq \\{0\\}$!" />
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==========================================
          TAB 4: PRACTICE DRILL (6 EXAM QUESTIONS)
         ========================================== */}
      {activeTab === 'drill' && (
        <div className="mx-auto max-w-4xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/85 px-4 py-3">
            <div className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100">
              Stig í hraðþjálfun:{' '}
              <span className="font-mono text-violet-600 dark:text-violet-400">
                {drillScore.correct} / {INJ_SURJ_DRILL_QUESTIONS.length}
              </span>
            </div>
            <button
              type="button"
              onClick={onResetDrill}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:text-rose-500 transition"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Endurstilla hraðþjálfun</span>
            </button>
          </div>

          <div className="space-y-4">
            {INJ_SURJ_DRILL_QUESTIONS.map((q, idx) => (
              <DrillQuestionCard
                key={q.id}
                q={q}
                index={idx}
                selectedIdx={drillScore.answers[q.id]}
                onSelect={(sel) =>
                  onAnswerDrill(q.id, sel, INJ_SURJ_DRILL_QUESTIONS)
                }
              />
            ))}
          </div>
        </div>
      )}

      {/* Bottom Guided Step Navigation */}
      <footer className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-slate-800">
        {activeTab !== 'arrows' ? (
          <button
            type="button"
            onClick={() => goTabIndex(-1)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-violet-400 transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Fyrra skref</span>
          </button>
        ) : (
          <div />
        )}

        {activeTab !== 'drill' && (
          <button
            type="button"
            onClick={() => goTabIndex(1)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-violet-500 transition"
          >
            <span>Næsta skref</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        )}
      </footer>
    </div>
  );
};

export default InjectiveSurjectiveStudio;
