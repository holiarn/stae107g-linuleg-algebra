import React, { useState, useEffect, useMemo } from 'react';
import {
  Mat3,
  det3,
  rref,
  fmtNum,
} from '../math/linalg';
import { MathTex, MathText } from '../components/MathTex';
import {
  FINAL_EXAM_QUESTIONS,
  EXAM_CATEGORIES,
  ExamCategory,
  FinalExamQuestion,
} from '../data/finalExamQuiz';
import {
  VerificationDeckProgress,
  FinalExamPracticeProgress,
} from '../hooks/useProgress';
import {
  Network,
  ListOrdered,
  ShieldCheck,
  GraduationCap,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Sparkles,
  Check,
  X,
  Shuffle,
  Filter,
} from 'lucide-react';

// ==========================================
// TAB 1 DATA: Invertible Matrix Theorem (16 statements in 4 clusters)
// ==========================================

interface ImtCluster {
  id: string;
  title: string;
  accentBorder: string;
  accentBadge: string;
  statements: string[];
}

const IMT_CLUSTERS: ImtCluster[] = [
  {
    id: 'inv_pivots',
    title: '1. Andhverfa & Vendistök',
    accentBorder: 'border-indigo-500/30',
    accentBadge: 'text-indigo-600 dark:text-indigo-400',
    statements: [
      'A er andhverfanlegt (til er A⁻¹)',
      'A er línujafngilt einingarfylkinu Iₙ',
      'A hefur n vendistök (eitt í hverri línu og dálki)',
      'Aᵀ er einnig andhverfanlegt',
    ],
  },
  {
    id: 'systems',
    title: '2. Jöfnuhneppi',
    accentBorder: 'border-cyan-500/30',
    accentBadge: 'text-cyan-600 dark:text-cyan-400',
    statements: [
      'Ax = 0 hefur aðeins augljósu lausnina (x = 0)',
      'Ax = b hefur a.m.k. eina lausn fyrir öll b ∈ ℝⁿ',
      'Ax = b hefur nákvæmlega eina lausn fyrir öll b ∈ ℝⁿ',
      'Nul A = {0} og nullity A = 0',
    ],
  },
  {
    id: 'cols_rank',
    title: '3. Dálkar, Grunnar & Rankur',
    accentBorder: 'border-violet-500/30',
    accentBadge: 'text-violet-600 dark:text-violet-400',
    statements: [
      'Dálkar A eru línulega óháðir',
      'Dálkar A spanna allt ℝⁿ (Col A = ℝⁿ)',
      'Dálkar A mynda grunn fyrir ℝⁿ',
      'rank A = n',
    ],
  },
  {
    id: 'maps_det_eigen',
    title: '4. Varpanir, Ákveða & Eigingildi',
    accentBorder: 'border-amber-500/30',
    accentBadge: 'text-amber-600 dark:text-amber-400',
    statements: [
      'Vörpunin T(x) = Ax er eintæk',
      'Vörpunin T(x) = Ax er átæk (og því gagntæk)',
      'det A ≠ 0',
      'λ = 0 er EKKI eigingildi A',
    ],
  },
];

interface ExamMatrixSample {
  id: string;
  label: string;
  matrix: Mat3;
  tex: string;
  fastestArgument: string;
}

const EXAM_MATRIX_SAMPLES: ExamMatrixSample[] = [
  {
    id: 'mat_a',
    label: 'Fylki A (Andhverfanlegt — Próf 2018)',
    matrix: [
      [1, -2, 2],
      [2, -1, 3],
      [0, 1, -1],
    ],
    tex: 'A = \\begin{bmatrix} 1 & -2 & 2 \\\\ 2 & -1 & 3 \\\\ 0 & 1 & -1 \\end{bmatrix}',
    fastestArgument:
      'Stikun eftir 3. línu gefur $\\det A = -1(3 - 4) + (-1)(-1 + 4) = 1 - 3 = -2 \\neq 0 \\implies$ skv. **Setningu 7.5 og 14.6** eru allar 16 fullyrðingarnar sannar ($\\text{rank } A = 3$, $\\text{nullity } A = 0$)!',
  },
  {
    id: 'mat_b',
    label: 'Fylki B (Óandhverfanlegt — Fyrirlestur 9)',
    matrix: [
      [1, 2, 3],
      [4, 5, 6],
      [7, 8, 9],
    ],
    tex: 'B = \\begin{bmatrix} 1 & 2 & 3 \\\\ 4 & 5 & 6 \\\\ 7 & 8 & 9 \\end{bmatrix}',
    fastestArgument:
      'Lína 3 er $2R_2 - R_1$, svo $\\det B = 0$ og aðeins $2$ vendistök fást ($\\text{rank } B = 2 < 3$, $\\text{nullity } B = 1$). Því er $\\lambda = 0$ eigingildi $B$ og allar 16 fullyrðingarnar eru **ósannar**!',
  },
  {
    id: 'mat_c',
    label: 'Fylki C (Andhverfanlegt — Fyrirlestur 14)',
    matrix: [
      [2, 1, -3],
      [-1, 0, 4],
      [3, 2, -5],
    ],
    tex: 'C = \\begin{bmatrix} 2 & 1 & -3 \\\\ -1 & 0 & 4 \\\\ 3 & 2 & -5 \\end{bmatrix}',
    fastestArgument:
      'Stikun eftir 2. línu (sem inniheldur $0$) gefur fljótt $\\det C = +1(-5 + 6) - 4(4 - 3) = -3 \\neq 0 \\implies$ allar 16 fullyrðingarnar eru **sannar** ($\\text{rank } C = 3$, $\\text{nullity } C = 0$)!',
  },
];

// ==========================================
// TAB 2 DATA: Gauss, LU & Cramer Stepper (2014 Final Exam Problem 1)
// ==========================================

type ExamMethodId = 'gauss' | 'lu' | 'cramer';

interface MethodStep {
  title: string;
  description: string;
  formulaTex: string;
  warningNote?: string;
}

const METHOD_WALKTHROUGHS: Record<
  ExamMethodId,
  { label: string; subtitle: string; steps: MethodStep[] }
> = {
  gauss: {
    label: 'Gauss-eyðing & Stallagerð',
    subtitle: 'Sígilda aðferðin fyrir öll línuleg jöfnuhneppi',
    steps: [
      {
        title: 'Skref 1: Setja upp aukna fylkið [A | b]',
        description:
          'Við skrifum stuðlafylkið $A$ og hægri hliðina $\\mathbf{b}$ í aukna fylkið $[A \\mid \\mathbf{b}]$. Fyrsta vendistakið okkar efst til vinstri er **$4$**.',
        formulaTex:
          '[A \\mid \\mathbf{b}] = \\left[\\begin{array}{ccc|c} \\mathbf{4} & -1 & -1 & 1 \\\\ 2 & 2 & 3 & 10 \\\\ 4 & -1 & -2 & -1 \\end{array}\\right]',
      },
      {
        title: 'Skref 2: Eyða fyrir neðan fyrsta vendistakið',
        description:
          'Við beitum línuaðgerðunum $R_2 \\leftarrow R_2 - \\frac{1}{2}R_1$ og $R_3 \\leftarrow R_3 - R_1$. Taktu eftir heppninni: annað stakið í línu 3 verður sjálfkrafa $0$, svo efra stallaform næst strax!',
        formulaTex:
          '\\xrightarrow[R_3 \\leftarrow R_3 - R_1]{R_2 \\leftarrow R_2 - \\frac{1}{2}R_1} \\left[\\begin{array}{ccc|c} 4 & -1 & -1 & 1 \\\\ 0 & \\mathbf{5/2} & 7/2 & 19/2 \\\\ 0 & 0 & \\mathbf{-1} & -2 \\end{array}\\right]',
      },
      {
        title: 'Skref 3: Lesa úr vendistökum (Setning 2.2)',
        description:
          'Við sjáum **3 vendistök** ($4$, $5/2$ og $-1$) í fyrstu þremur dálkunum og ekkert vendistak í hægri dálkinum. Því er $\\text{rank } A = 3$, $\\text{nullity } A = 0$ (engar frjálsar breytur) og jöfnuhneppið hefur **nákvæmlega eina lausn**.',
        formulaTex:
          '\\text{rank } A = 3, \\quad \\text{nullity } A = 0 \\quad\\Longrightarrow\\quad \\text{Einkvæm lausn skv. Setningu 2.2}',
      },
      {
        title: 'Skref 4: Endurinnsetning (Back-substitution) & prófun',
        description:
          'Við leysum neðan frá og upp: neðsta línan gefur $-z = -2 \\Rightarrow z = 2$, önnur línan gefur $y = 1$ og fyrsta línan gefur $x = 1$. Stingum $(1, 1, 2)$ aftur inn í upphaflegu jöfnurnar til að tryggja 100% rétt svar!',
        formulaTex:
          '\\begin{aligned} -z = -2 &\\implies z = 2 \\\\ \\tfrac{5}{2}y + \\tfrac{7}{2}(2) = \\tfrac{19}{2} &\\implies y = 1 \\\\ 4x - 1 - 2 = 1 &\\implies x = 1 \\end{aligned} \\qquad \\mathbf{x} = \\begin{bmatrix} 1 \\\\ 1 \\\\ 2 \\end{bmatrix}',
      },
    ],
  },
  lu: {
    label: 'LU-þáttun (A = LU)',
    subtitle: 'Þáttun í neðra og efra þríhyrningsfylki',
    steps: [
      {
        title: 'Skref 1: Markmið LU-þáttunar',
        description:
          'Við viljum þátta $A = LU$ þar sem $L$ er **neðra einingarþríhyrningsfylki** ($1$ á hornalínunni) og $U$ er efra stallaform, með því að nota **eingöngu** samlagningu margfeldis línu við aðra línu (engin línuskipti og enga línuskölun!).',
        formulaTex:
          'A = \\begin{bmatrix} 4 & -1 & -1 \\\\ 2 & 2 & 3 \\\\ 4 & -1 & -2 \\end{bmatrix} = \\begin{bmatrix} 1 & 0 & 0 \\\\ L_{21} & 1 & 0 \\\\ L_{31} & L_{32} & 1 \\end{bmatrix} U',
      },
      {
        title: 'Skref 2: Skrá margfaldarana beint inn í L',
        description:
          'Í Gauss-eyðingunni gerðum við $R_2 - \\frac{1}{2}R_1$ (svo $L_{21} = +\\frac{1}{2}$), $R_3 - 1\\cdot R_1$ (svo $L_{31} = +1$) og þurftum $0 \\cdot R_2$ í þriðju línu (svo $L_{32} = 0$).',
        formulaTex:
          'L = \\begin{bmatrix} 1 & 0 & 0 \\\\ 1/2 & 1 & 0 \\\\ 1 & 0 & 1 \\end{bmatrix}, \\qquad U = \\begin{bmatrix} 4 & -1 & -1 \\\\ 0 & 5/2 & 7/2 \\\\ 0 & 0 & -1 \\end{bmatrix}',
        warningNote: 'Passaðu formerkið: ef þú gerir Rᵢ - k·Rⱼ fer +k í L!',
      },
      {
        title: 'Skref 3: Forinnsetning (Leysa Ly = b fyrir y)',
        description:
          'Þar sem $A\\mathbf{x} = L(U\\mathbf{x}) = \\mathbf{b}$ setjum við $\\mathbf{y} = U\\mathbf{x}$ og leysum fyrst $L\\mathbf{y} = \\mathbf{b}$ ofan frá og niður:',
        formulaTex:
          '\\begin{bmatrix} 1 & 0 & 0 \\\\ 1/2 & 1 & 0 \\\\ 1 & 0 & 1 \\end{bmatrix} \\begin{bmatrix} y_1 \\\\ y_2 \\\\ y_3 \\end{bmatrix} = \\begin{bmatrix} 1 \\\\ 10 \\\\ -1 \\end{bmatrix} \\implies \\begin{cases} y_1 = 1 \\\\ y_2 = 10 - \\tfrac{1}{2}(1) = \\tfrac{19}{2} \\\\ y_3 = -1 - 1 = -2 \\end{cases}',
      },
      {
        title: 'Skref 4: Endurinnsetning (Leysa Ux = y fyrir x)',
        description:
          'Loks leysum við efra þríhyrningshneppið $U\\mathbf{x} = \\mathbf{y}$ neðan frá og upp og fáum sömu einkvæmu lausnina:',
        formulaTex:
          '\\begin{bmatrix} 4 & -1 & -1 \\\\ 0 & 5/2 & 7/2 \\\\ 0 & 0 & -1 \\end{bmatrix} \\begin{bmatrix} x \\\\ y \\\\ z \\end{bmatrix} = \\begin{bmatrix} 1 \\\\ 19/2 \\\\ -2 \\end{bmatrix} \\implies \\begin{cases} z = 2 \\\\ y = 1 \\\\ x = 1 \\end{cases}',
      },
    ],
  },
  cramer: {
    label: 'Regla Cramers',
    subtitle: 'Lausn með ákveðum þegar det A ≠ 0',
    steps: [
      {
        title: 'Skref 1: Forsenduprófun (Skylda á lokaprófi!)',
        description:
          'Áður en Reglu Cramers er beitt verður að staðfesta að $\\det(A) \\neq 0$. Úr efra þríhyrningsfylkinu $U$ (þar sem engin línuskipti voru gerð) er $\\det(A)$ margfeldi hornalínustakanna:',
        formulaTex:
          '\\det(A) = 4 \\cdot \\frac{5}{2} \\cdot (-1) = -10 \\neq 0 \\quad\\Longrightarrow\\quad \\text{Regla Cramers gildir!}',
      },
      {
        title: 'Skref 2: Finna x með því að skipta út dálki 1 fyrir b',
        description:
          'Við myndum fylkið $A_1$ með því að setja hægri hliðina $\\mathbf{b} = (1, 10, -1)^T$ í 1. dálk $A$:',
        formulaTex:
          '\\det(A_1) = \\det\\begin{bmatrix} \\mathbf{1} & -1 & -1 \\\\ \\mathbf{10} & 2 & 3 \\\\ \\mathbf{-1} & -1 & -2 \\end{bmatrix} = -10 \\implies x = \\frac{\\det(A_1)}{\\det(A)} = \\frac{-10}{-10} = 1',
      },
      {
        title: 'Skref 3: Finna y með því að skipta út dálki 2 fyrir b',
        description:
          'Við myndum fylkið $A_2$ með því að setja $\\mathbf{b}$ í 2. dálk $A$:',
        formulaTex:
          '\\det(A_2) = \\det\\begin{bmatrix} 4 & \\mathbf{1} & -1 \\\\ 2 & \\mathbf{10} & 3 \\\\ 4 & \\mathbf{-1} & -2 \\end{bmatrix} = -10 \\implies y = \\frac{\\det(A_2)}{\\det(A)} = \\frac{-10}{-10} = 1',
      },
      {
        title: 'Skref 4: Finna z með því að skipta út dálki 3 fyrir b',
        description:
          'Við myndum fylkið $A_3$ með því að setja $\\mathbf{b}$ í 3. dálk $A$:',
        formulaTex:
          '\\det(A_3) = \\det\\begin{bmatrix} 4 & -1 & \\mathbf{1} \\\\ 2 & 2 & \\mathbf{10} \\\\ 4 & -1 & \\mathbf{-1} \\end{bmatrix} = -20 \\implies z = \\frac{\\det(A_3)}{\\det(A)} = \\frac{-20}{-10} = 2',
      },
    ],
  },
};

// ==========================================
// TAB 3 DATA: 6 Exam Verification Trainer Cases
// ==========================================

export interface VerificationCase {
  id: string;
  title: string;
  examSource: string;
  problemTex: string;
  candidateTex: string;
  isValid: boolean;
  verificationTex: string;
  explanation: string;
  proTip: string;
}

export const VERIFICATION_CASES: VerificationCase[] = [
  {
    id: 'vc_1',
    title: '1. Jöfnuhneppi (Ax = b)',
    examSource: 'Sígild prófgildra',
    problemTex:
      'A = \\begin{bmatrix} 1 & -1 & -2 \\\\ -2 & 1 & 2 \\\\ 3 & -2 & -4 \\end{bmatrix}, \\quad \\mathbf{b} = \\begin{bmatrix} -3 \\\\ 5 \\\\ -9 \\end{bmatrix}',
    candidateTex: '\\text{Tillaga nemanda: } \\mathbf{x} = \\begin{bmatrix} 2 \\\\ 1 \\\\ 2 \\end{bmatrix}',
    isValid: false,
    verificationTex:
      'A\\mathbf{x} = \\begin{bmatrix} 1(2) - 1(1) - 2(2) \\\\ -2(2) + 1(1) + 2(2) \\\\ 3(2) - 2(1) - 4(2) \\end{bmatrix} = \\begin{bmatrix} -3 \\;\\checkmark \\\\ \\mathbf{1 \\neq 5 \\;\\times} \\\\ -4 \\neq -9 \\;\\times \\end{bmatrix}',
    explanation:
      'Villa í lausn! Fyrsta jafnan gefur $2 - 1 - 4 = -3$ ✓, **en önnur jafnan gefur** $-4 + 1 + 4 = 1 \\neq 5$ ✗ (og sú þriðja $-4 \\neq -9$).',
    proTip:
      'Prófaðu ALLTAF allar jöfnurnar — það er mjög algengt að röng lausn passi í 1. jöfnu vegna þess að 1. jafna var notuð síðast í endurinnsetningunni!',
  },
  {
    id: 'vc_2',
    title: '2. Andhverfa fylkis (A⁻¹)',
    examSource: 'Próf 2018',
    problemTex:
      'A = \\begin{bmatrix} 1 & -2 & 2 \\\\ 2 & -1 & 3 \\\\ 0 & 1 & -1 \\end{bmatrix}',
    candidateTex:
      '\\text{Tillaga nemanda: } A^{-1} = \\begin{bmatrix} 1 & 0 & 2 \\\\ -1 & 1/2 & -1/2 \\\\ -1 & 1/2 & -3/2 \\end{bmatrix}',
    isValid: true,
    verificationTex:
      'A A^{-1} = \\begin{bmatrix} 1+2-2 & 0-1+1 & 2+1-3 \\\\ 2+1-3 & 0-1/2+3/2 & 4+1/2-9/2 \\\\ 0-1+1 & 0+1/2-1/2 & 0-1/2+3/2 \\end{bmatrix} = \\begin{bmatrix} 1 & 0 & 0 \\\\ 0 & 1 & 0 \\\\ 0 & 0 & 1 \\end{bmatrix} = I_3 \\;\\checkmark',
    explanation:
      'Stenst prófun! Bein fylkjamargföldun staðfestir að $A A^{-1} = I_3$, svo andhverfan er 100% rétt.',
    proTip:
      'Fyrir ferningsfylki nægir að athuga $A A^{-1} = I_n$ (þá gildir $A^{-1} A = I_n$ sjálfkrafa skv. Löngu setningunni).',
  },
  {
    id: 'vc_3',
    title: '3. Eiginvigur (Av = λv)',
    examSource: 'Próf 2018',
    problemTex:
      'A = \\begin{bmatrix} 1 & 2 & 4 \\\\ 0 & 1 & 2 \\\\ 0 & 0 & 3 \\end{bmatrix}',
    candidateTex:
      '\\text{Tillaga nemanda: } \\lambda = 3, \\quad \\mathbf{v} = \\begin{bmatrix} 2 \\\\ 1 \\\\ 1 \\end{bmatrix}',
    isValid: false,
    verificationTex:
      'A\\mathbf{v} = \\begin{bmatrix} 1(2)+2(1)+4(1) \\\\ 0+1(1)+2(1) \\\\ 0+0+3(1) \\end{bmatrix} = \\begin{bmatrix} \\mathbf{8} \\\\ 3 \\\\ 3 \\end{bmatrix} \\neq \\begin{bmatrix} \\mathbf{6} \\\\ 3 \\\\ 3 \\end{bmatrix} = 3\\mathbf{v} \\;\\times',
    explanation:
      'Villa í lausn! $A\\mathbf{v} = (8, 3, 3)^T$ er ekki jafnt $3\\mathbf{v} = (6, 3, 3)^T$. (Réttur eiginvigur fyrir $\\lambda = 3$ er $\\mathbf{v} = (3, 1, 1)^T$, sem gefur $A\\mathbf{v} = (9, 3, 3)^T = 3\\mathbf{v}$.)',
    proTip:
      'Eiginvigraprófun tekur innan við 10 sekúndur og grípur næstum allar formerkja- og deilingarvillur úr $(A - \\lambda I)\\mathbf{v} = \\mathbf{0}$!',
  },
  {
    id: 'vc_4',
    title: '4. Þverstæður grunnur (uᵢ · uⱼ = 0)',
    examSource: 'Próf 2017',
    problemTex:
      '\\text{Kanna hvort } \\mathcal{B} \\text{ sé þverstæður grunnur fyrir } \\mathbb{R}^3:',
    candidateTex:
      '\\mathcal{B} = \\{(1, 0, 1),\\; (-1, 2, 1),\\; (-2, -2, 2)\\}',
    isValid: true,
    verificationTex:
      '\\begin{aligned} (1,0,1) \\cdot (-1,2,1) &= -1 + 0 + 1 = 0 \\;\\checkmark \\\\ (1,0,1) \\cdot (-2,-2,2) &= -2 + 0 + 2 = 0 \\;\\checkmark \\\\ (-1,2,1) \\cdot (-2,-2,2) &= 2 - 4 + 2 = 0 \\;\\checkmark \\end{aligned}',
    explanation:
      'Stenst prófun! Öll þrjú innfeldin eru $0$ og enginn vigranna er núllvigurinn, svo þessir 3 hornréttu ónúllvigrar eru sjálfkrafa línulega óháðir og mynda þverstæðan grunn fyrir $\\mathbb{R}^3$.',
    proTip:
      'Gættu orðalagsins á prófi: þessi grunnur er **þverstæður** (orthogonal), en EKKI **þverstaðlaður** (orthonormal) því lengdirnar eru $\\sqrt{2}, \\sqrt{6}, \\sqrt{12} \\neq 1$.',
  },
  {
    id: 'vc_5',
    title: '5. LU-þáttun (LU = A)',
    examSource: 'Klassísk formerkisgildra',
    problemTex:
      'A = \\begin{bmatrix} 3 & 1 & -2 \\\\ -6 & 0 & 7 \\\\ 9 & 5 & 1 \\end{bmatrix}',
    candidateTex:
      'L = \\begin{bmatrix} 1 & 0 & 0 \\\\ 2 & 1 & 0 \\\\ 3 & 1 & 1 \\end{bmatrix}, \\quad U = \\begin{bmatrix} 3 & 1 & -2 \\\\ 0 & 2 & 3 \\\\ 0 & 0 & 4 \\end{bmatrix}',
    isValid: false,
    verificationTex:
      '(LU)_{21} = 2 \\cdot 3 + 1 \\cdot 0 + 0 \\cdot 0 = \\mathbf{+6 \\neq -6} = A_{21} \\;\\times',
    explanation:
      'Villa í lausn! Stakið $(LU)_{21}$ verður $+6$ í stað $-6$. Til að eyða $-6$ með $3$ gerum við $R_2 + 2R_1 = R_2 - (-2)R_1$, svo margfaldarinn í $L_{21}$ á að vera **$-2$**, ekki $+2$!',
    proTip:
      'Þú þarft ekki einu sinni að margfalda allt $LU$ til að komast á snoðir um formerkjavillu: athugaðu fyrsta dálk $L$ margfaldaðan við $U_{11}$ strax!',
  },
  {
    id: 'vc_6',
    title: '6. Hornalínugering (A = PDP⁻¹)',
    examSource: 'Snjalla prófunarbragðið',
    problemTex:
      'A = \\begin{bmatrix} 4 & 1 \\\\ 2 & 3 \\end{bmatrix}',
    candidateTex:
      'P = \\begin{bmatrix} 1 & 1 \\\\ 1 & -2 \\end{bmatrix}, \\quad D = \\begin{bmatrix} 5 & 0 \\\\ 0 & 2 \\end{bmatrix}',
    isValid: true,
    verificationTex:
      'AP = \\begin{bmatrix} 5 & 2 \\\\ 5 & -4 \\end{bmatrix} = \\begin{bmatrix} 1 & 1 \\\\ 1 & -2 \\end{bmatrix}\\begin{bmatrix} 5 & 0 \\\\ 0 & 2 \\end{bmatrix} = PD \\;\\checkmark, \\quad \\det P = -3 \\neq 0 \\;\\checkmark',
    explanation:
      'Stenst prófun! $AP = PD$ gildir og dálkar $P$ eru línulega óháðir ($\\det P = -3 \\neq 0$), sem jafngildir $A = PDP^{-1}$.',
    proTip:
      'Reiknaðu ALDREI $P^{-1}$ bara til að sannreyna hornalínugeringu! Prófaðu frekar $AP = PD$ og að $P$ sé andhverfanlegt — það er helmingi fljótlegra og miklu öruggara.',
  },
];

function shufflePick<T>(items: T[], count: number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy.slice(0, count);
}

export interface Module6ExamMasteryProps {
  initialTab?: 'imt' | 'methods' | 'verify' | 'exam';
  initialExamMode?: 'practice' | 'mock';
  launchMockSignal?: number;
  verificationDeck: VerificationDeckProgress;
  onRecordVerification: (
    caseId: string,
    verdict: 'valid' | 'invalid',
    allCases: Array<{ id: string; isValid: boolean }>
  ) => void;
  onResetVerification: () => void;
  finalExamPractice: FinalExamPracticeProgress;
  onRecordFinalPractice: (
    questionId: string,
    selectedIdx: number,
    allQuestions: Array<{ id: string; correctIndex: number }>
  ) => void;
  onResetFinalPractice: () => void;
  bestMockExam?: { correct: number; total: number };
  onRecordMockExam: (correct: number, total: number) => void;
}

export const Module6ExamMastery: React.FC<Module6ExamMasteryProps> = ({
  initialTab = 'imt',
  initialExamMode = 'practice',
  launchMockSignal = 0,
  verificationDeck,
  onRecordVerification,
  onResetVerification,
  finalExamPractice,
  onRecordFinalPractice,
  onResetFinalPractice,
  bestMockExam,
  onRecordMockExam,
}) => {
  const [activeTab, setActiveTab] = useState<'imt' | 'methods' | 'verify' | 'exam'>(
    initialTab
  );

  // Tab 1 State: IMT Explorer
  const [isInvertible, setIsInvertible] = useState<boolean>(true);
  const [selectedSampleId, setSelectedSampleId] = useState<string>('mat_a');

  // Tab 2 State: Gauss / LU / Cramer Stepper
  const [methodId, setMethodId] = useState<ExamMethodId>('gauss');
  const [methodStepIdx, setMethodStepIdx] = useState<number>(0);

  // Tab 4 State: Final Exam Quiz (Practice vs 15-Question Mock Exam)
  const [examMode, setExamMode] = useState<'practice' | 'mock'>(initialExamMode);
  const [practiceCategory, setPracticeCategory] = useState<'ALL' | ExamCategory>('ALL');
  const [mockQuestions, setMockQuestions] = useState<FinalExamQuestion[]>(() =>
    shufflePick(FINAL_EXAM_QUESTIONS, 15)
  );
  const [mockAnswers, setMockAnswers] = useState<Record<string, number>>({});
  const [mockSubmitted, setMockSubmitted] = useState<boolean>(false);
  const [reviewWrongOnly, setReviewWrongOnly] = useState<boolean>(false);

  // Respond to external CTA "Taka 15 spurninga lokaprófshermingu →"
  useEffect(() => {
    if (launchMockSignal > 0) {
      setActiveTab('exam');
      setExamMode('mock');
      setMockQuestions(shufflePick(FINAL_EXAM_QUESTIONS, 15));
      setMockAnswers({});
      setMockSubmitted(false);
      setReviewWrongOnly(false);
    }
  }, [launchMockSignal]);

  // Live metrics for selected Tab 1 matrix
  const activeSample = useMemo(
    () =>
      EXAM_MATRIX_SAMPLES.find((s) => s.id === selectedSampleId) ??
      EXAM_MATRIX_SAMPLES[0],
    [selectedSampleId]
  );

  const sampleMetrics = useMemo(() => {
    const d = det3(activeSample.matrix);
    const r = rref(activeSample.matrix);
    return {
      det: d,
      rank: r.rank,
      nullity: r.nullity,
      invertible: Math.abs(d) > 1e-6,
    };
  }, [activeSample]);

  const handleSelectSampleMatrix = (sample: ExamMatrixSample) => {
    setSelectedSampleId(sample.id);
    const d = det3(sample.matrix);
    setIsInvertible(Math.abs(d) > 1e-6);
  };

  // Tab 2 active walkthrough
  const activeWalkthrough = METHOD_WALKTHROUGHS[methodId];
  const currentWalkStep = activeWalkthrough.steps[methodStepIdx];

  // Tab 4 Practice filtered list
  const filteredPracticeQuestions = useMemo(() => {
    if (practiceCategory === 'ALL') return FINAL_EXAM_QUESTIONS;
    return FINAL_EXAM_QUESTIONS.filter((q) => q.category === practiceCategory);
  }, [practiceCategory]);

  // Tab 4 Mock Exam scoring & unit breakdown
  const mockEvaluation = useMemo(() => {
    let totalCorrect = 0;
    const byCategory: Record<ExamCategory, { correct: number; total: number }> = {
      'Skilgreiningar & Setningar': { correct: 0, total: 0 },
      'Eining 1–2': { correct: 0, total: 0 },
      'Eining 3–4': { correct: 0, total: 0 },
      'Eining 5–6': { correct: 0, total: 0 },
    };

    for (const q of mockQuestions) {
      byCategory[q.category].total++;
      if (mockAnswers[q.id] === q.correctIndex) {
        totalCorrect++;
        byCategory[q.category].correct++;
      }
    }

    return { totalCorrect, byCategory };
  }, [mockQuestions, mockAnswers]);

  const startNewMockExam = () => {
    setMockQuestions(shufflePick(FINAL_EXAM_QUESTIONS, 15));
    setMockAnswers({});
    setMockSubmitted(false);
    setReviewWrongOnly(false);
  };

  const handleSubmitMockExam = () => {
    setMockSubmitted(true);
    onRecordMockExam(mockEvaluation.totalCorrect, mockQuestions.length);
  };

  const displayedMockQuestions = useMemo(() => {
    if (!mockSubmitted || !reviewWrongOnly) return mockQuestions;
    return mockQuestions.filter((q) => mockAnswers[q.id] !== q.correctIndex);
  }, [mockQuestions, mockSubmitted, reviewWrongOnly, mockAnswers]);

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center rounded-lg bg-indigo-500/15 px-2.5 py-1 text-xs font-bold text-indigo-600 dark:text-indigo-300 border border-indigo-500/30">
            Módúll 6 · Lokahnykkur
          </span>
          <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-300 border border-emerald-500/30">
            <Sparkles className="h-3.5 w-3.5" />
            Allt námsefni STÆ107G
          </span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Lokaprófsmynstur, setningar & sannreyning
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-3xl">
          Heildarþjálfun fyrir lokaprófið í STÆ107G: Langa setningin um andhverfanleg fylki, skref-fyrir-skref lausnaraðferðir, villuleit og 20 spurninga lokaprófsbanki.
        </p>
      </header>

      {/* 4 Sub-Tab Switcher */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5">
        {(
          [
            ['imt', '1. Langa setningin', 'Andhverfanleg fylki (16 liðir)', Network],
            ['methods', '2. Gauss, LU & Cramer', 'Skref-fyrir-skref (Próf 2014)', ListOrdered],
            ['verify', '3. Sannreyndu lausnina!', `Villuleitarþjálfi (${verificationDeck.correct}/6)`, ShieldCheck],
            ['exam', '4. Lokaprófshermir', '20 spurninga prófbanki', GraduationCap],
          ] as const
        ).map(([id, title, sub, Icon]) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex items-start gap-3 rounded-2xl border p-3.5 text-left transition ${
                active
                  ? 'bg-indigo-600 text-white border-indigo-500 shadow-md shadow-indigo-600/20'
                  : 'bg-white dark:bg-slate-900/80 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 hover:border-indigo-400'
              }`}
            >
              <Icon
                className={`h-5 w-5 shrink-0 mt-0.5 ${
                  active ? 'text-white' : 'text-indigo-500'
                }`}
              />
              <div>
                <div className="text-xs sm:text-sm font-bold leading-tight">
                  {title}
                </div>
                <div
                  className={`mt-0.5 text-[11px] ${
                    active ? 'text-indigo-100' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {sub}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* ==========================================
          TAB 1: INVERTIBLE MATRIX THEOREM EXPLORER
         ========================================== */}
      {activeTab === 'imt' && (
        <section className="space-y-6">
          {/* Core Logical Rule Banner */}
          <div className="rounded-2xl border border-indigo-500/30 bg-indigo-500/[0.07] px-5 py-4 flex items-center gap-3">
            <Sparkles className="h-5 w-5 shrink-0 text-indigo-500" />
            <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
              Jafngildar fullyrðingar: Ef EIN er sönn eru ALLAR sannar. Ef EIN er ósönn eru ALLAR ósannar.
            </p>
          </div>

          {/* Master State Toggle */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <button
              onClick={() => setIsInvertible(true)}
              className={`flex items-center justify-center gap-2.5 rounded-2xl border-2 px-5 py-4 text-sm font-extrabold transition ${
                isInvertible
                  ? 'border-emerald-500 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 shadow-sm'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 text-slate-500 hover:border-emerald-400/50'
              }`}
            >
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
              <span>A er andhverfanlegt (ALLAR fullyrðingar SANNAR ✓)</span>
            </button>

            <button
              onClick={() => setIsInvertible(false)}
              className={`flex items-center justify-center gap-2.5 rounded-2xl border-2 px-5 py-4 text-sm font-extrabold transition ${
                !isInvertible
                  ? 'border-rose-500 bg-rose-500/15 text-rose-800 dark:text-rose-200 shadow-sm'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 text-slate-500 hover:border-rose-400/50'
              }`}
            >
              <XCircle className="h-5 w-5 shrink-0 text-rose-500" />
              <span>A er óandhverfanlegt (ALLAR fullyrðingar ÓSANNAR ✗)</span>
            </button>
          </div>

          {/* 16 Equivalent Statements in 4 Color-Coded Clusters */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {IMT_CLUSTERS.map((cluster) => (
              <div
                key={cluster.id}
                className={`rounded-2xl border ${cluster.accentBorder} bg-white dark:bg-slate-900/80 p-5 shadow-xs space-y-3`}
              >
                <div className="flex items-center justify-between">
                  <h3 className={`text-xs font-extrabold uppercase tracking-wider ${cluster.accentBadge}`}>
                    {cluster.title}
                  </h3>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                      isInvertible
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                    }`}
                  >
                    {isInvertible ? '4 / 4 SANNAR ✓' : '4 / 4 ÓSANNAR ✗'}
                  </span>
                </div>

                <div className="space-y-2">
                  {cluster.statements.map((stmt) => (
                    <button
                      key={stmt}
                      onClick={() => setIsInvertible((v) => !v)}
                      title="Smelltu til að snúa öllum 16 jafngildu fullyrðingunum við"
                      className={`w-full flex items-center justify-between gap-2.5 rounded-xl border px-3.5 py-2.5 text-left text-xs sm:text-sm font-medium transition ${
                        isInvertible
                          ? 'border-emerald-500/35 bg-emerald-500/[0.07] text-slate-800 dark:text-slate-100 hover:bg-emerald-500/15'
                          : 'border-rose-500/35 bg-rose-500/[0.07] text-slate-700 dark:text-slate-300 line-through decoration-rose-500/60 hover:bg-rose-500/15'
                      }`}
                    >
                      <span>{stmt}</span>
                      {isInvertible ? (
                        <Check className="h-4 w-4 shrink-0 text-emerald-500" />
                      ) : (
                        <X className="h-4 w-4 shrink-0 text-rose-500" />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Interactive Live "Próf-fylki" Selector */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5 sm:p-6 shadow-xs space-y-5">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                Gagnvirkur próf-fylkja prófari (Setning 7.5 & Setning 14.6)
              </span>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                Prófaðu raunveruleg 3×3 fylki úr prófum og fyrirlestrum
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              {EXAM_MATRIX_SAMPLES.map((sample) => {
                const selected = sample.id === selectedSampleId;
                return (
                  <button
                    key={sample.id}
                    onClick={() => handleSelectSampleMatrix(sample)}
                    className={`rounded-xl border p-3.5 text-left text-xs font-bold transition ${
                      selected
                        ? 'border-indigo-500 bg-indigo-500/10 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 text-slate-700 dark:text-slate-300 hover:border-slate-300'
                    }`}
                  >
                    {sample.label}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
              <div className="lg:col-span-5 rounded-xl bg-slate-50 dark:bg-slate-950/90 border border-slate-200 dark:border-slate-800 p-4 text-center">
                <MathTex tex={activeSample.tex} block />
                <div className="mt-2 flex items-center justify-center gap-4 text-xs font-mono">
                  <span>det = {fmtNum(sampleMetrics.det)}</span>
                  <span>·</span>
                  <span>rank = {sampleMetrics.rank}</span>
                  <span>·</span>
                  <span>nullity = {sampleMetrics.nullity}</span>
                </div>
              </div>

              <div
                className={`lg:col-span-7 rounded-xl border p-4 space-y-2 ${
                  sampleMetrics.invertible
                    ? 'border-emerald-500/40 bg-emerald-500/10'
                    : 'border-rose-500/40 bg-rose-500/10'
                }`}
              >
                <div className="text-xs font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                  Skjótasta röksemdin á prófi:
                </div>
                <p className="text-xs sm:text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                  <MathText text={activeSample.fastestArgument} />
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ==========================================
          TAB 2: GAUSS, LU & CRAMER STEPPER
         ========================================== */}
      {activeTab === 'methods' && (
        <section className="space-y-6">
          {/* Problem Statement Card */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5 sm:p-6 shadow-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                Lokapróf STÆ107G 2014 — Dæmi 1 (Þrjár ólíkar lausnarleiðir)
              </span>
              <span className="rounded-full bg-emerald-500/15 px-3 py-0.5 text-xs font-mono font-bold text-emerald-700 dark:text-emerald-300">
                Sönn lausn: (x, y, z) = (1, 1, 2) · det A = -10
              </span>
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-slate-950/90 border border-slate-200 dark:border-slate-800 p-3 text-center">
              <MathTex
                tex={
                  '4x - y - z = 1, \\qquad 2x + 2y + 3z = 10, \\qquad 4x - y - 2z = -1'
                }
                block
              />
            </div>

            {/* Method Selector */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2">
              {(['gauss', 'lu', 'cramer'] as const).map((mId) => {
                const info = METHOD_WALKTHROUGHS[mId];
                const active = methodId === mId;
                return (
                  <button
                    key={mId}
                    onClick={() => {
                      setMethodId(mId);
                      setMethodStepIdx(0);
                    }}
                    className={`rounded-xl border p-3 text-left transition ${
                      active
                        ? 'border-indigo-500 bg-indigo-500/10 dark:bg-indigo-500/15'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 hover:border-slate-300'
                    }`}
                  >
                    <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                      {info.label}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                      {info.subtitle}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interactive Step Card */}
          <div className="rounded-2xl border border-indigo-500/30 bg-white dark:bg-slate-900/85 p-5 sm:p-7 shadow-sm space-y-5">
            {/* Step Progress Dots */}
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                {activeWalkthrough.steps.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => setMethodStepIdx(idx)}
                    className={`h-8 w-8 rounded-full font-mono text-xs font-bold transition ${
                      idx === methodStepIdx
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : idx < methodStepIdx
                        ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                    }`}
                  >
                    {idx + 1}
                  </button>
                ))}
              </div>

              <button
                onClick={() => setMethodStepIdx(0)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Byrja aftur</span>
              </button>
            </div>

            <div className="space-y-3">
              <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                {currentWalkStep.title}
              </h3>
              <p className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-slate-200">
                <MathText text={currentWalkStep.description} />
              </p>

              <div className="rounded-xl bg-slate-50 dark:bg-slate-950/90 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 text-center overflow-x-auto">
                <MathTex tex={currentWalkStep.formulaTex} block />
              </div>

              {currentWalkStep.warningNote && (
                <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 flex items-center gap-2.5 text-xs sm:text-sm font-bold text-amber-800 dark:text-amber-200">
                  <AlertTriangle className="h-5 w-5 shrink-0 text-amber-500" />
                  <span>{currentWalkStep.warningNote}</span>
                </div>
              )}
            </div>

            {/* Stepper Controls */}
            <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                disabled={methodStepIdx === 0}
                onClick={() => setMethodStepIdx((s) => Math.max(0, s - 1))}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>Fyrra skref</span>
              </button>

              <span className="text-xs font-mono text-slate-500">
                Skref {methodStepIdx + 1} af {activeWalkthrough.steps.length}
              </span>

              <button
                disabled={methodStepIdx === activeWalkthrough.steps.length - 1}
                onClick={() =>
                  setMethodStepIdx((s) =>
                    Math.min(activeWalkthrough.steps.length - 1, s + 1)
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs sm:text-sm font-bold text-white disabled:opacity-40 hover:bg-indigo-500 transition"
              >
                <span>Næsta skref</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* ==========================================
          TAB 3: VERIFICATION & EXAM TRAP TRAINER
         ========================================== */}
      {activeTab === 'verify' && (
        <section className="space-y-6">
          {/* Amber Exam Rule Callout */}
          <div className="rounded-2xl border-2 border-amber-500/50 bg-amber-500/10 p-5 flex items-start gap-3.5">
            <AlertTriangle className="h-6 w-6 shrink-0 text-amber-500 mt-0.5" />
            <blockquote className="text-xs sm:text-sm font-semibold leading-relaxed text-amber-950 dark:text-amber-100">
              „Á lokaprófi í STÆ107G er sérstaklega dregið MEIRA frá fyrir rangt svar þegar auðvelt er að prófa lausnina (jöfnuhneppi, andhverfur, eiginvigrar). Ef lausnin stenst ekki prófun áttu að taka það skýrt fram!“
            </blockquote>
          </div>

          {/* Score Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 px-5 py-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Sannreyningarþjálfi: Gríptu villurnar áður en þú skilar!
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Kannaðu hverja lausn í huganum eða á rissblaði og veldu hvort hún standist prófun.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <span className="rounded-full bg-indigo-500/15 px-3.5 py-1 text-xs font-extrabold text-indigo-600 dark:text-indigo-300 border border-indigo-500/30">
                Einkunn: {verificationDeck.correct} / {VERIFICATION_CASES.length}
              </span>
              {Object.keys(verificationDeck.answers).length > 0 && (
                <button
                  onClick={onResetVerification}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Endurstilla</span>
                </button>
              )}
            </div>
          </div>

          {/* 6 Verification Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {VERIFICATION_CASES.map((vc) => {
              const userPick = verificationDeck.answers[vc.id];
              const isAnswered = userPick !== undefined;
              const userGotItRight =
                (userPick === 'valid' && vc.isValid) ||
                (userPick === 'invalid' && !vc.isValid);

              return (
                <div
                  key={vc.id}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/85 p-5 shadow-xs flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                        {vc.title}
                      </h3>
                      <span className="rounded bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                        {vc.examSource}
                      </span>
                    </div>

                    <div className="rounded-xl bg-slate-50 dark:bg-slate-950/90 border border-slate-200 dark:border-slate-800 p-3 text-xs overflow-x-auto space-y-1">
                      <MathTex tex={vc.problemTex} block />
                      <MathTex tex={vc.candidateTex} block />
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        onClick={() =>
                          onRecordVerification(vc.id, 'valid', VERIFICATION_CASES)
                        }
                        className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs sm:text-sm font-bold transition ${
                          isAnswered && vc.isValid
                            ? 'border-emerald-500 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200'
                            : isAnswered && userPick === 'valid' && !vc.isValid
                            ? 'border-rose-500 bg-rose-500/15 text-rose-800 dark:text-rose-200'
                            : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:border-emerald-400'
                        }`}
                      >
                        <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                        <span>Stenst prófun ✓</span>
                      </button>

                      <button
                        onClick={() =>
                          onRecordVerification(vc.id, 'invalid', VERIFICATION_CASES)
                        }
                        className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs sm:text-sm font-bold transition ${
                          isAnswered && !vc.isValid
                            ? 'border-emerald-500 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200'
                            : isAnswered && userPick === 'invalid' && vc.isValid
                            ? 'border-rose-500 bg-rose-500/15 text-rose-800 dark:text-rose-200'
                            : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:border-rose-400'
                        }`}
                      >
                        <XCircle className="h-4 w-4 text-rose-500" />
                        <span>Villa í lausn! ✗</span>
                      </button>
                    </div>

                    {isAnswered && (
                      <div
                        className={`rounded-xl border p-3.5 text-xs leading-relaxed space-y-2 ${
                          userGotItRight
                            ? 'border-emerald-500/40 bg-emerald-500/10 text-slate-800 dark:text-slate-200'
                            : 'border-amber-500/40 bg-amber-500/10 text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        <div className="font-extrabold">
                          {userGotItRight
                            ? 'Vel gert — rétt greining!'
                            : 'Gættu þín — skoðum útreikninginn:'}
                        </div>
                        <div className="rounded-lg bg-white/90 dark:bg-slate-950/80 p-2 border border-slate-200 dark:border-slate-800 overflow-x-auto">
                          <MathTex tex={vc.verificationTex} block />
                        </div>
                        <p>
                          <MathText text={vc.explanation} />
                        </p>
                        <p className="text-indigo-700 dark:text-indigo-300 font-medium">
                          <strong>Prófráð:</strong> <MathText text={vc.proTip} />
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ==========================================
          TAB 4: 20-QUESTION FINAL EXAM SIMULATOR
         ========================================== */}
      {activeTab === 'exam' && (
        <section className="space-y-6">
          {/* Mode Switcher */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setExamMode('practice')}
                className={`rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold transition ${
                  examMode === 'practice'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                Æfingahamur (20 spurningar eftir flokkum)
              </button>

              <button
                onClick={() => setExamMode('mock')}
                className={`rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold transition ${
                  examMode === 'mock'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                Prófhamur (15 blandaðar spurningar)
              </button>
            </div>

            {examMode === 'practice' ? (
              <div className="flex items-center gap-3">
                <span className="rounded-full bg-indigo-500/15 px-3 py-1 text-xs font-bold text-indigo-600 dark:text-indigo-300">
                  Æfingabanki: {finalExamPractice.correct} / {FINAL_EXAM_QUESTIONS.length}
                </span>
                {Object.keys(finalExamPractice.answers).length > 0 && (
                  <button
                    onClick={onResetFinalPractice}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Hreinsa</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-3">
                {bestMockExam && (
                  <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                    Besta próf: {bestMockExam.correct} / {bestMockExam.total}
                  </span>
                )}
                <button
                  onClick={startNewMockExam}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                >
                  <Shuffle className="h-3.5 w-3.5" />
                  <span>Stokka nýtt próf</span>
                </button>
              </div>
            )}
          </div>

          {examMode === 'practice' ? (
            /* PRACTICE MODE */
            <div className="space-y-5">
              {/* Category Filter Pills */}
              <div className="flex flex-wrap items-center gap-2">
                <Filter className="h-4 w-4 text-slate-400 mr-1" />
                {(['ALL', ...EXAM_CATEGORIES] as const).map((cat) => {
                  const active = practiceCategory === cat;
                  return (
                    <button
                      key={cat}
                      onClick={() => setPracticeCategory(cat)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-bold border transition ${
                        active
                          ? 'bg-indigo-600 text-white border-indigo-500'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-indigo-400'
                      }`}
                    >
                      {cat === 'ALL' ? 'Allir flokkar (20)' : cat}
                    </button>
                  );
                })}
              </div>

              {/* Questions List with Instant Feedback */}
              <div className="space-y-4">
                {filteredPracticeQuestions.map((q) => {
                  const selected = finalExamPractice.answers[q.id];
                  const isAnswered = selected !== undefined;
                  const isCorrect = selected === q.correctIndex;

                  return (
                    <div
                      key={q.id}
                      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/85 p-5 shadow-xs space-y-3.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="rounded bg-indigo-500/15 px-2 py-0.5 font-mono text-xs font-bold text-indigo-600 dark:text-indigo-300">
                            #{q.number}
                          </span>
                          <span className="rounded bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                            {q.category}
                          </span>
                        </div>
                        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          {q.sourceTag}
                        </span>
                      </div>

                      <p className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100">
                        <MathText text={q.question} />
                      </p>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {q.options.map((opt, oIdx) => {
                          const isThisSelected = selected === oIdx;
                          const isThisCorrect = oIdx === q.correctIndex;

                          let btnStyle =
                            'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 hover:border-indigo-400 text-slate-700 dark:text-slate-200';
                          if (isAnswered) {
                            if (isThisCorrect) {
                              btnStyle =
                                'border-emerald-500/70 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200 font-medium';
                            } else if (isThisSelected) {
                              btnStyle =
                                'border-rose-500/70 bg-rose-500/10 text-rose-800 dark:text-rose-200';
                            } else {
                              btnStyle =
                                'border-slate-200/50 dark:border-slate-800/50 opacity-60 text-slate-500';
                            }
                          }

                          return (
                            <button
                              key={oIdx}
                              onClick={() =>
                                onRecordFinalPractice(
                                  q.id,
                                  oIdx,
                                  FINAL_EXAM_QUESTIONS
                                )
                              }
                              className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-xs sm:text-sm transition ${btnStyle}`}
                            >
                              <span>
                                <MathText text={opt} />
                              </span>
                              {isAnswered && isThisCorrect && (
                                <Check className="h-4 w-4 shrink-0 text-emerald-500" />
                              )}
                              {isAnswered && isThisSelected && !isThisCorrect && (
                                <X className="h-4 w-4 shrink-0 text-rose-500" />
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {isAnswered && (
                        <div
                          className={`rounded-xl border p-3.5 text-xs sm:text-sm leading-relaxed ${
                            isCorrect
                              ? 'border-emerald-500/35 bg-emerald-500/10 text-slate-800 dark:text-slate-200'
                              : 'border-amber-500/35 bg-amber-500/10 text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          <p className="font-bold mb-1">
                            {isCorrect ? 'Rétt svar!' : 'Skoðum rökstuðninginn:'}
                          </p>
                          <p>
                            <MathText text={q.explanation} />
                          </p>
                          <p className="mt-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-300">
                            Tilvísun: <MathText text={q.theoremRef} />
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            /* MOCK EXAM MODE (15 SHUFFLED QUESTIONS) */
            <div className="space-y-6">
              {mockSubmitted && (
                <div className="rounded-2xl border-2 border-indigo-500/50 bg-white dark:bg-slate-900 p-6 shadow-md space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                        Niðurstaða lokaprófshermingar
                      </span>
                      <h3 className="text-2xl font-extrabold text-slate-900 dark:text-white mt-0.5">
                        {mockEvaluation.totalCorrect} af {mockQuestions.length} rétt (
                        {Math.round(
                          (mockEvaluation.totalCorrect / mockQuestions.length) * 100
                        )}
                        %)
                      </h3>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {mockEvaluation.totalCorrect < mockQuestions.length && (
                        <button
                          onClick={() => setReviewWrongOnly((v) => !v)}
                          className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                            reviewWrongOnly
                              ? 'border-rose-500 bg-rose-500/15 text-rose-700 dark:text-rose-300'
                              : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          {reviewWrongOnly
                            ? 'Sýna allar 15 spurningar'
                            : 'Skoða aðeins rangar spurningar'}
                        </button>
                      )}
                      <button
                        onClick={startNewMockExam}
                        className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-500 transition"
                      >
                        Taka nýtt próf
                      </button>
                    </div>
                  </div>

                  {/* Breakdown by Unit */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {EXAM_CATEGORIES.map((cat) => {
                      const stat = mockEvaluation.byCategory[cat];
                      return (
                        <div
                          key={cat}
                          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 p-3"
                        >
                          <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                            {cat}
                          </div>
                          <div className="mt-1 font-mono text-base font-extrabold text-slate-900 dark:text-white">
                            {stat.correct} / {stat.total}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Mock Questions */}
              <div className="space-y-4">
                {displayedMockQuestions.map((q) => {
                  const qIdxInExam = mockQuestions.findIndex((item) => item.id === q.id);
                  const selected = mockAnswers[q.id];
                  const isCorrect = selected === q.correctIndex;

                  return (
                    <div
                      key={q.id}
                      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/85 p-5 shadow-xs space-y-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400">
                          Prófspurning {qIdxInExam + 1} af 15
                        </span>
                        <span className="rounded bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          {q.category}
                        </span>
                      </div>

                      <p className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100">
                        <MathText text={q.question} />
                      </p>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {q.options.map((opt, oIdx) => {
                          const isSelected = selected === oIdx;
                          const isThisCorrect = oIdx === q.correctIndex;

                          let btnStyle = isSelected
                            ? 'border-indigo-500 bg-indigo-500/15 text-indigo-900 dark:text-indigo-100 font-semibold'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 hover:border-indigo-400 text-slate-700 dark:text-slate-200';

                          if (mockSubmitted) {
                            if (isThisCorrect) {
                              btnStyle =
                                'border-emerald-500/70 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200 font-medium';
                            } else if (isSelected) {
                              btnStyle =
                                'border-rose-500/70 bg-rose-500/10 text-rose-800 dark:text-rose-200';
                            } else {
                              btnStyle =
                                'border-slate-200/50 dark:border-slate-800/50 opacity-60 text-slate-500';
                            }
                          }

                          return (
                            <button
                              key={oIdx}
                              disabled={mockSubmitted}
                              onClick={() =>
                                setMockAnswers((prev) => ({
                                  ...prev,
                                  [q.id]: oIdx,
                                }))
                              }
                              className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-xs sm:text-sm transition ${btnStyle}`}
                            >
                              <span>
                                <MathText text={opt} />
                              </span>
                              {mockSubmitted && isThisCorrect && (
                                <Check className="h-4 w-4 shrink-0 text-emerald-500" />
                              )}
                              {mockSubmitted && isSelected && !isThisCorrect && (
                                <X className="h-4 w-4 shrink-0 text-rose-500" />
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {mockSubmitted && (
                        <div
                          className={`rounded-xl border p-3.5 text-xs sm:text-sm leading-relaxed ${
                            isCorrect
                              ? 'border-emerald-500/35 bg-emerald-500/10 text-slate-800 dark:text-slate-200'
                              : 'border-rose-500/35 bg-rose-500/10 text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          <p className="font-bold mb-1">
                            {isCorrect ? 'Rétt!' : 'Rangt eða ósvarað — rökstuðningur:'}
                          </p>
                          <p>
                            <MathText text={q.explanation} />
                          </p>
                          <p className="mt-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-300">
                            Tilvísun: <MathText text={q.theoremRef} />
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {!mockSubmitted && (
                <div className="rounded-2xl border border-indigo-500/30 bg-indigo-500/[0.06] p-5 flex flex-wrap items-center justify-between gap-4">
                  <span className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200">
                    Svarað: {Object.keys(mockAnswers).length} af {mockQuestions.length} spurningum
                  </span>

                  <button
                    onClick={handleSubmitMockExam}
                    className="rounded-xl bg-indigo-600 px-6 py-3 text-sm font-extrabold text-white shadow-md shadow-indigo-600/25 hover:bg-indigo-500 transition"
                  >
                    Skila prófi og sjá sundurliðun →
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
};

export default Module6ExamMastery;
