import type { ModuleId } from '../hooks/useProgress';

/**
 * Worked, fully verified problems from past STÆ107G final exams (2018, 2016, 2014)
 * and homework set 11. Every number below has been checked by hand and by script.
 *
 * Text fields are rendered with <MathText> ($...$ inline math, **bold**, *italic*);
 * `tex` fields are rendered as display-mode KaTeX blocks.
 */

export type ExamTipKind = 'exam' | 'theorem';

export interface ExamStep {
  /** Short Icelandic step title. */
  title: string;
  /** Explanation text (MathText syntax). */
  text?: string;
  /** Display-mode derivation lines. */
  tex?: string[];
  /** Optional subtle tip badge. */
  tip?: { kind: ExamTipKind; text: string };
}

export interface ExamVerification {
  /** What to check (MathText syntax). */
  text: string;
  /** Display-mode check lines. */
  tex: string[];
}

export interface ExamExample {
  id: string;
  moduleId: ModuleId;
  /** Selector pill label, e.g. "Lokapróf 2018 · Dæmi 4 (Ekki hornalínugeranlegt)". */
  pillLabel: string;
  /** Source badge, e.g. "STÆ107G · Des. 2018 · Dæmi 1 (20%)". */
  source: string;
  /** Focus tag shown beside the source badge. */
  focus: string;
  /** Problem intro (MathText syntax). */
  statement: string;
  /** Display-mode data for the problem (matrices, systems). */
  statementTex?: string[];
  /** Lettered sub-questions (MathText syntax). */
  parts?: string[];
  /** Solution steps, revealed one at a time. */
  steps: ExamStep[];
  /** Final step: the fast manual check. */
  verification: ExamVerification;
}

const r = String.raw;

export const EXAM_EXAMPLES: ExamExample[] = [
  // ───────────────────────── Module 1 ─────────────────────────
  {
    id: 'm1-2018-d1',
    moduleId: 'mod1',
    pillLabel: 'Lokapróf 2018 · Dæmi 1 (Jöfnuhneppi & Nul A)',
    source: 'STÆ107G · Des. 2018 · Dæmi 1 (20%)',
    focus: 'Rudd stallagerð · stikun lausna',
    statement: 'Gefin eru fylkið $A$ og vigurinn $\\mathbf{b}$:',
    statementTex: [
      r`A = \begin{bmatrix} 1 & -1 & -2 & -8 \\ -2 & 1 & 2 & 9 \\ 3 & -2 & -4 & -16 \end{bmatrix}, \qquad \mathbf{b} = \begin{bmatrix} -3 \\ 5 \\ -9 \end{bmatrix}`,
    ],
    parts: [
      '(a) Leysið $A\\mathbf{x} = \\mathbf{b}$.',
      '(b) Leysið $A\\mathbf{x} = \\mathbf{0}$.',
      '(c) Finnið $\\text{rank } A$ og $\\dim(\\text{Nul } A)$.',
    ],
    steps: [
      {
        title: 'Aukið fylki og línuaðgerðir',
        text: 'Setjum upp aukna fylkið $[A \\mid \\mathbf{b}]$. Fyrst $R_2 \\leftarrow R_2 + 2R_1$ og $R_3 \\leftarrow R_3 - 3R_1$, síðan $R_3 \\leftarrow R_3 + R_2$:',
        tex: [
          r`\left[\begin{array}{cccc|c} 1 & -1 & -2 & -8 & -3 \\ -2 & 1 & 2 & 9 & 5 \\ 3 & -2 & -4 & -16 & -9 \end{array}\right] \sim \left[\begin{array}{cccc|c} 1 & -1 & -2 & -8 & -3 \\ 0 & -1 & -2 & -7 & -1 \\ 0 & 0 & 0 & 1 & -1 \end{array}\right]`,
          r`\sim \left[\begin{array}{cccc|c} \boxed{1} & 0 & 0 & 0 & -3 \\ 0 & \boxed{1} & 2 & 0 & 8 \\ 0 & 0 & 0 & \boxed{1} & -1 \end{array}\right] \quad (\text{rudd stallagerð})`,
        ],
        tip: {
          kind: 'exam',
          text: 'Leiðin í rudda stallagerð: $R_2 \\leftarrow -R_2$, $R_2 \\leftarrow R_2 - 7R_3$, $R_1 \\leftarrow R_1 + 8R_3$, $R_1 \\leftarrow R_1 + R_2$. Skrifið hverja línuaðgerð — það gefur hlutastig þótt reikningsvilla slæðist inn.',
        },
      },
      {
        title: '(a) Lesa lausnina — frjáls breyta',
        text: 'Vendidálkar eru 1, 2 og 4, svo $x_3$ er **frjáls breyta**. Setjum $x_3 = t$: $x_1 = -3$, $x_2 = 8 - 2t$, $x_4 = -1$.',
        tex: [
          r`\mathbf{x} = \begin{bmatrix} -3 \\ 8 \\ 0 \\ -1 \end{bmatrix} + t\begin{bmatrix} 0 \\ -2 \\ 1 \\ 0 \end{bmatrix}, \qquad t \in \mathbb{R}`,
        ],
      },
      {
        title: '(b) Óhliðraða hneppið $A\\mathbf{x} = \\mathbf{0}$',
        text: 'Sama línuafoxun, en hægri hliðin er alltaf $\\mathbf{0}$ — sérlausnin hverfur og eftir stendur stikaða línan:',
        tex: [r`\mathbf{x} = t\begin{bmatrix} 0 \\ -2 \\ 1 \\ 0 \end{bmatrix}, \qquad t \in \mathbb{R}`],
        tip: {
          kind: 'theorem',
          text: 'Lausnamengi $A\\mathbf{x} = \\mathbf{b}$ er $\\mathbf{p} + \\text{Nul } A$: sérlausn hliðruð um allar lausnir óhliðraða hneppisins.',
        },
      },
      {
        title: '(c) Metorð og vídd núllrúms',
        text: '3 vendistök gefa $\\text{rank } A = 3$, og 1 frjáls breyta gefur $\\dim(\\text{Nul } A) = 1$.',
        tex: [r`\text{rank } A = 3, \qquad \dim(\text{Nul } A) = 1`],
        tip: {
          kind: 'theorem',
          text: 'Metorðasetningin: $\\text{rank } A + \\dim(\\text{Nul } A) = n$ (fjöldi dálka).',
        },
      },
    ],
    verification: {
      text: 'Stingið sérlausninni og stefnuvigrinum aftur inn í upphaflega fylkið $A$ (ekki rudda fylkið!) og athugið metorðasetninguna:',
      tex: [
        r`A\begin{bmatrix} -3 \\ 8 \\ 0 \\ -1 \end{bmatrix} = \begin{bmatrix} -3 - 8 + 0 + 8 \\ 6 + 8 + 0 - 9 \\ -9 - 16 + 0 + 16 \end{bmatrix} = \begin{bmatrix} -3 \\ 5 \\ -9 \end{bmatrix} = \mathbf{b} \;\checkmark`,
        r`A\begin{bmatrix} 0 \\ -2 \\ 1 \\ 0 \end{bmatrix} = \begin{bmatrix} 2 - 2 \\ -2 + 2 \\ 4 - 4 \end{bmatrix} = \mathbf{0} \;\checkmark \qquad 3 + 1 = 4 = n \;\checkmark`,
      ],
    },
  },

  // ───────────────────────── Module 2 ─────────────────────────
  {
    id: 'm2-2018-d2',
    moduleId: 'mod2',
    pillLabel: 'Lokapróf 2018 · Dæmi 2 (Andhverfa)',
    source: 'STÆ107G · Des. 2018 · Dæmi 2 (20%)',
    focus: 'Andhverfa með $[A \\mid I]$',
    statement: 'Gefið er fylkið',
    statementTex: [r`A = \begin{bmatrix} 1 & -2 & 2 \\ 2 & -1 & 3 \\ 0 & 1 & -1 \end{bmatrix}.`],
    parts: [
      '(a) Finnið $A^{-1}$.',
      '(b) Útskýrið hvernig nota má $A^{-1}$ til að leysa $A\\mathbf{x} = \\mathbf{b}$.',
    ],
    steps: [
      {
        title: 'Setja upp $[A \\mid I]$ og eyða undir $a_{11}$',
        text: 'Gerum $R_2 \\leftarrow R_2 - 2R_1$ og víxlum svo $R_2 \\leftrightarrow R_3$ (þá fæst 1 sem vendistak án brota):',
        tex: [
          r`\left[\begin{array}{ccc|ccc} 1 & -2 & 2 & 1 & 0 & 0 \\ 2 & -1 & 3 & 0 & 1 & 0 \\ 0 & 1 & -1 & 0 & 0 & 1 \end{array}\right] \sim \left[\begin{array}{ccc|ccc} 1 & -2 & 2 & 1 & 0 & 0 \\ 0 & 1 & -1 & 0 & 0 & 1 \\ 0 & 3 & -1 & -2 & 1 & 0 \end{array}\right]`,
        ],
        tip: { kind: 'exam', text: 'Línuvíxl breyta ekki lausninni — notið þau til að fá þægilegt vendistak.' },
      },
      {
        title: 'Klára í rudda stallagerð',
        text: '$R_3 \\leftarrow R_3 - 3R_2$, $R_3 \\leftarrow \\tfrac12 R_3$, svo $R_2 \\leftarrow R_2 + R_3$, $R_1 \\leftarrow R_1 - 2R_3$ og $R_1 \\leftarrow R_1 + 2R_2$:',
        tex: [
          r`\sim \left[\begin{array}{ccc|ccc} 1 & -2 & 2 & 1 & 0 & 0 \\ 0 & 1 & -1 & 0 & 0 & 1 \\ 0 & 0 & 2 & -2 & 1 & -3 \end{array}\right] \sim \left[\begin{array}{ccc|ccc} 1 & 0 & 0 & 1 & 0 & 2 \\ 0 & 1 & 0 & -1 & \tfrac12 & -\tfrac12 \\ 0 & 0 & 1 & -1 & \tfrac12 & -\tfrac32 \end{array}\right]`,
          r`A^{-1} = \begin{bmatrix} 1 & 0 & 2 \\ -1 & \tfrac{1}{2} & -\tfrac{1}{2} \\ -1 & \tfrac{1}{2} & -\tfrac{3}{2} \end{bmatrix}`,
        ],
        tip: {
          kind: 'theorem',
          text: '$A$ er andhverfanlegt þá og því aðeins að $A \\sim I$; þá breytir sama runa línuaðgerða $I$ í $A^{-1}$.',
        },
      },
      {
        title: '(b) Leysa $A\\mathbf{x} = \\mathbf{b}$ með $A^{-1}$',
        text: 'Margföldum báðar hliðar **frá vinstri** með $A^{-1}$ (fylkjamargföldun er ekki víxlin):',
        tex: [r`A^{-1}(A\mathbf{x}) = A^{-1}\mathbf{b} \;\Longrightarrow\; I\mathbf{x} = A^{-1}\mathbf{b} \;\Longrightarrow\; \mathbf{x} = A^{-1}\mathbf{b}`],
        tip: { kind: 'theorem', text: 'Lausnin er þá **ótvíræð** fyrir hvert $\\mathbf{b} \\in \\mathbb{R}^3$.' },
      },
    ],
    verification: {
      text: 'Margfaldið $AA^{-1}$ út — ein röng tala í $A^{-1}$ sést strax:',
      tex: [
        r`AA^{-1} = \begin{bmatrix} 1 & -2 & 2 \\ 2 & -1 & 3 \\ 0 & 1 & -1 \end{bmatrix}\begin{bmatrix} 1 & 0 & 2 \\ -1 & \tfrac{1}{2} & -\tfrac{1}{2} \\ -1 & \tfrac{1}{2} & -\tfrac{3}{2} \end{bmatrix} = \begin{bmatrix} 1 & 0 & 0 \\ 0 & 1 & 0 \\ 0 & 0 & 1 \end{bmatrix} = I_3 \;\checkmark`,
        r`\text{t.d. } (AA^{-1})_{13} = 1\cdot 2 + (-2)(-\tfrac12) + 2(-\tfrac32) = 2 + 1 - 3 = 0`,
      ],
    },
  },
  {
    id: 'm2-2014-d1',
    moduleId: 'mod2',
    pillLabel: 'Lokapróf 2014 · Dæmi 1 (Gauss, Cramer & LU)',
    source: 'STÆ107G · Des. 2014 · Dæmi 1',
    focus: 'Þrjár lausnaraðferðir',
    statement: 'Leysið jöfnuhneppið',
    statementTex: [
      r`\begin{aligned} 4x - y - z &= 1 \\ 2x + 2y + 3z &= 10 \\ 4x - y - 2z &= -1 \end{aligned}`,
    ],
    parts: [
      '(i) með Gauss-eyðingu,',
      '(ii) með reglu Cramers (sýnið að $\\det A \\neq 0$),',
      '(iii) með LU-þáttun.',
    ],
    steps: [
      {
        title: '(i) Gauss-eyðing',
        text: '$R_3 \\leftarrow R_3 - R_1$ gefur strax $-z = -2$, svo $z = 2$. Síðan $R_2 \\leftarrow R_2 - \\tfrac12 R_1$ og innsetning aftur á bak:',
        tex: [
          r`\left[\begin{array}{ccc|c} 4 & -1 & -1 & 1 \\ 2 & 2 & 3 & 10 \\ 4 & -1 & -2 & -1 \end{array}\right] \sim \left[\begin{array}{ccc|c} 4 & -1 & -1 & 1 \\ 0 & \tfrac52 & \tfrac72 & \tfrac{19}{2} \\ 0 & 0 & -1 & -2 \end{array}\right]`,
          r`z = 2, \quad \tfrac52 y + 7 = \tfrac{19}{2} \Rightarrow y = 1, \quad 4x - 1 - 2 = 1 \Rightarrow x = 1`,
        ],
      },
      {
        title: '(ii) Regla Cramers',
        text: 'Fyrst $\\det A \\neq 0$ (annars má ekki nota regluna). $A_i$ fæst með því að setja $\\mathbf{b}$ í stað dálks $i$:',
        tex: [
          r`\det A = 4(-4+3) + 1(-4-12) - 1(-2-8) = -4 - 16 + 10 = -10 \neq 0`,
          r`\det A_1 = -10, \quad \det A_2 = -10, \quad \det A_3 = -20`,
          r`x = \tfrac{-10}{-10} = 1, \quad y = \tfrac{-10}{-10} = 1, \quad z = \tfrac{-20}{-10} = 2`,
        ],
        tip: { kind: 'theorem', text: 'Regla Cramers: $x_i = \\dfrac{\\det A_i(\\mathbf{b})}{\\det A}$ gildir aðeins ef $\\det A \\neq 0$.' },
      },
      {
        title: '(iii) LU-þáttun',
        text: '$L$ geymir margfaldarana úr línuaðgerðunum ($\\tfrac12$ og $1$), $U$ er efra þríhyrningsfylkið úr (i). Leysum $L\\mathbf{y} = \\mathbf{b}$ áfram og síðan $U\\mathbf{x} = \\mathbf{y}$ aftur á bak:',
        tex: [
          r`L = \begin{bmatrix} 1 & 0 & 0 \\ \tfrac12 & 1 & 0 \\ 1 & 0 & 1 \end{bmatrix}, \quad U = \begin{bmatrix} 4 & -1 & -1 \\ 0 & \tfrac52 & \tfrac72 \\ 0 & 0 & -1 \end{bmatrix}`,
          r`L\mathbf{y} = \mathbf{b} \Rightarrow \mathbf{y} = \begin{bmatrix} 1 \\ \tfrac{19}{2} \\ -2 \end{bmatrix}, \qquad U\mathbf{x} = \mathbf{y} \Rightarrow \mathbf{x} = \begin{bmatrix} 1 \\ 1 \\ 2 \end{bmatrix}`,
        ],
        tip: { kind: 'exam', text: 'Fljót athugun á þáttuninni: margfaldið $LU$ og berið saman við $A$.' },
      },
    ],
    verification: {
      text: 'Stingið $(x, y, z) = (1, 1, 2)$ inn í **allar þrjár** upphaflegu jöfnurnar:',
      tex: [r`4 - 1 - 2 = 1 \;\checkmark \qquad 2 + 2 + 6 = 10 \;\checkmark \qquad 4 - 1 - 4 = -1 \;\checkmark`],
    },
  },
  {
    id: 'm2-2018-d3a',
    moduleId: 'mod2',
    pillLabel: 'Lokapróf 2018 · Dæmi 3(a) (Er vörpunin T línuleg?)',
    source: 'STÆ107G · 11. des. 2018 · Dæmi 3(a) (10%)',
    focus: 'Sönnun á línuleika vörpunar',
    statement:
      'Skilgreinum vörpunina $T: \\mathbb{R}^2 \\to \\mathbb{R}^2$ með $T(x_1, x_2) = (0,\\, 2x_1 - 4x_2)$. Er $T$ línuleg vörpun? Rökstyðjið.',
    statementTex: [r`T(x_1, x_2) = (0,\; 2x_1 - 4x_2)`],
    steps: [
      {
        title: 'Aðferð 1: Skilgreiningin (öruggasta prófleiðin)',
        text: 'Látum $\\mathbf{u} = (u_1, u_2)$ og $\\mathbf{v} = (v_1, v_2)$ vera tvo vigra í $\\mathbb{R}^2$ og $c \\in \\mathbb{R}$. Til að $T$ sé línuleg þarf hún að varðveita bæði **samlagningu** og **skölun**:',
        tex: [
          r`\text{(1) } T(\mathbf{u} + \mathbf{v}) = T(\mathbf{u}) + T(\mathbf{v}), \qquad \text{(2) } T(c\mathbf{u}) = cT(\mathbf{u})`,
        ],
      },
      {
        title: 'Sannreyna samlagningarreglu',
        text: 'Reiknum $T(\\mathbf{u} + \\mathbf{v})$ og slítum í sundur:',
        tex: [
          r`\begin{aligned} T(\mathbf{u} + \mathbf{v}) &= T(u_1 + v_1,\; u_2 + v_2) \\ &= \big(0,\; 2(u_1 + v_1) - 4(u_2 + v_2)\big) \\ &= (0,\; 2u_1 - 4u_2) + (0,\; 2v_1 - 4v_2) = T(\mathbf{u}) + T(\mathbf{v}) \;\checkmark \end{aligned}`,
        ],
      },
      {
        title: 'Sannreyna skölunarreglu',
        text: 'Reiknum $T(c\\mathbf{u})$ og tökum $c$ út fyrir sviga:',
        tex: [
          r`T(c\mathbf{u}) = T(cu_1, cu_2) = (0,\; 2cu_1 - 4cu_2) = c(0,\; 2u_1 - 4u_2) = cT(\mathbf{u}) \;\checkmark`,
        ],
        tip: {
          kind: 'theorem',
          text: 'Bæði skilyrðin standast fyrir öll $\\mathbf{u}, \\mathbf{v} \\in \\mathbb{R}^2$ og $c \\in \\mathbb{R}$, svo $T$ er **línuleg vörpun**.',
        },
      },
      {
        title: 'Aðferð 2: Fylkjaform (styttri leiðin) & algengar gildrur',
        text: 'Einnig má rita vörpunina beint sem fylkjamargföldun $T(\\mathbf{x}) = A\\mathbf{x}$ og vísa í setninguna um að sérhver fylkjavörpun sé línuleg:',
        tex: [
          r`T\begin{bmatrix} x_1 \\ x_2 \end{bmatrix} = \begin{bmatrix} 0 \\ 2x_1 - 4x_2 \end{bmatrix} = \begin{bmatrix} 0 & 0 \\ 2 & -4 \end{bmatrix}\begin{bmatrix} x_1 \\ x_2 \end{bmatrix}`,
        ],
        tip: {
          kind: 'exam',
          text: '**Algengar gildrur á prófi:** Ef fastaliður bætist við (t.d. $(1, 2x_1 - 4x_2)$ þá er $T(\\mathbf{0}) \\neq \\mathbf{0}$) eða ef ólínulegir liðir birtast ($x_1^2$, $x_1 x_2$, $|x_1|$), þá er $T$ **ekki** línuleg — nefndu þá eitt konkret tölulegt mótdæmi (t.d. $T(\\mathbf{0}) \\neq \\mathbf{0}$ eða $T(2\\mathbf{u}) \\neq 2T(\\mathbf{u})$)!',
        },
      },
    ],
    verification: {
      text: 'Fljót athugun á prófi: berðu saman $T(\\mathbf{0}) = \\mathbf{0}$ og prófaðu einingavigrana $\\mathbf{e}_1 + \\mathbf{e}_2$:',
      tex: [
        r`T(0,0) = (0,0) \;\checkmark, \qquad T(1,1) = (0,-2) = (0,2) + (0,-4) = T(1,0) + T(0,1) \;\checkmark`,
      ],
    },
  },

  // ───────────────────────── Module 3 ─────────────────────────
  {
    id: 'm3-2018-d3b',
    moduleId: 'mod3',
    pillLabel: 'Lokapróf 2018 · Dæmi 3(b) (Hlutrúmsgildran)',
    source: 'STÆ107G · Des. 2018 · Dæmi 3(b) (10%)',
    focus: 'Hlutrúmsgildran',
    statement:
      'Látum $W = \\{(x_1, x_2) \\in \\mathbb{R}^2 \\mid x_1^2 - x_2^2 = 0\\}$. Er $W$ hlutrúm í $\\mathbb{R}^2$? Rökstyðjið.',
    steps: [
      {
        title: 'Skilyrðin þrjú fyrir hlutrúmi',
        text: '$W$ er hlutrúm þá og því aðeins að öll þrjú skilyrðin gildi:',
        tex: [
          r`\text{(i) } \mathbf{0} \in W, \qquad \text{(ii) } \mathbf{u}, \mathbf{v} \in W \Rightarrow \mathbf{u} + \mathbf{v} \in W, \qquad \text{(iii) } \mathbf{u} \in W \Rightarrow c\mathbf{u} \in W`,
        ],
      },
      {
        title: 'Gildran: (i) og (iii) standast!',
        text: '$0^2 - 0^2 = 0$, svo $\\mathbf{0} \\in W$. Og margföldun með fasta heldur sér líka:',
        tex: [r`(cx_1)^2 - (cx_2)^2 = c^2(x_1^2 - x_2^2) = c^2 \cdot 0 = 0`],
        tip: {
          kind: 'exam',
          text: 'Margir hætta hér og svara „já“. Það þarf að athuga **öll** þrjú skilyrðin — eitt mótdæmi nægir til að fella $W$.',
        },
      },
      {
        title: 'Mótdæmi fyrir samlagningu',
        text: '$\\mathbf{u} = (1, 1)$ og $\\mathbf{v} = (1, -1)$ eru báðir í $W$ ($1 - 1 = 0$), en summan er það ekki:',
        tex: [r`\mathbf{u} + \mathbf{v} = (2, 0), \qquad 2^2 - 0^2 = 4 \neq 0 \;\Longrightarrow\; \mathbf{u} + \mathbf{v} \notin W`],
        tip: { kind: 'theorem', text: 'Niðurstaða: $W$ er **ekki** hlutrúm í $\\mathbb{R}^2$.' },
      },
    ],
    verification: {
      text: 'Rúmfræðilegt innsæi: $x_1^2 - x_2^2 = (x_1 - x_2)(x_1 + x_2) = 0$, svo $W$ er sammengi tveggja lína gegnum upphafspunkt — „X“ — og summa vigra á sitt hvorri línu lendir utan X-sins:',
      tex: [
        r`W = \{x_2 = x_1\} \cup \{x_2 = -x_1\}, \qquad (1,1) + (1,-1) = (2,0) \notin W \;\checkmark`,
      ],
    },
  },
  {
    id: 'm3-2014-d3',
    moduleId: 'mod3',
    pillLabel: 'Lokapróf 2014 · Dæmi 3 (Fylki vörpunar í grunni B: [T]_B = P⁻¹BP)',
    source: 'STÆ107G · Des. 2014 · Dæmi 3',
    focus: 'Vörpunarfylki $[T]_{\\mathcal{B}} = P^{-1}BP$',
    statement:
      'Gefið er vigramengið $\\mathcal{B}$ í $\\mathbb{R}^3$, fylkið $B$ og línulega vörpunin $T(\\mathbf{x}) = B\\mathbf{x}$:',
    statementTex: [
      r`\mathcal{B} = \left\{\begin{bmatrix}1\\1\\1\end{bmatrix},\; \begin{bmatrix}1\\-1\\1\end{bmatrix},\; \begin{bmatrix}1\\1\\0\end{bmatrix}\right\}, \qquad B = \begin{bmatrix}2 & 1 & 2\\ 0 & 3 & 2\\ 1 & -1 & 1\end{bmatrix}, \qquad T(\mathbf{x}) = B\mathbf{x}`,
    ],
    parts: [
      '(i) Sýnið að $\\mathcal{B}$ sé grunnur fyrir $\\mathbb{R}^3$.',
      '(ii) Finnið hnitaskiptafylkið $P$ frá $\\mathcal{B}$ yfir í staðalgrunninn $\\mathcal{E}$.',
      '(iii) Finnið fylki vörpunarinnar $[T]_{\\mathcal{B}}$ m.t.t. grunnsins $\\mathcal{B}$.',
    ],
    steps: [
      {
        title: '(i)–(ii) Mynda $P = P_{\\mathcal{E}\\leftarrow\\mathcal{B}}$ og sýna $\\det P \\neq 0$',
        text: 'Setjum vigra $\\mathcal{B}$ sem dálka í hnitaskiptafylkið $P$ (það er beint svarið við (ii)!). Þróum $\\det P$ eftir 3. dálki þar sem neðsta stakið er $0$:',
        tex: [
          r`P = P_{\mathcal{E}\leftarrow\mathcal{B}} = \begin{bmatrix} 1 & 1 & 1 \\ 1 & -1 & 1 \\ 1 & 1 & 0 \end{bmatrix}`,
          r`\det P = 1\det\begin{bmatrix} 1 & -1 \\ 1 & 1 \end{bmatrix} - 1\det\begin{bmatrix} 1 & 1 \\ 1 & 1 \end{bmatrix} + 0 = (1 + 1) - 0 = 2 \neq 0`,
        ],
        tip: {
          kind: 'theorem',
          text: 'Þar sem $\\det P = 2 \\neq 0$ eru $3$ vigrar í $\\mathbb{R}^3$ línulega óháðir og spanna allt $\\mathbb{R}^3$, svo $\\mathcal{B}$ er **grunnur**.',
        },
      },
      {
        title: 'Finna $P^{-1}$ með Gauss-Jordan: $[P \\mid I_3] \\sim [I_3 \\mid P^{-1}]$',
        text: 'Línuaðgerðir á $[P \\mid I_3]$ ($R_2 - R_1$, $R_3 - R_1$, síðan $R_2 \\leftrightarrow R_3$ og eytt upp á við):',
        tex: [
          r`\left[\begin{array}{ccc|ccc} 1 & 1 & 1 & 1 & 0 & 0 \\ 1 & -1 & 1 & 0 & 1 & 0 \\ 1 & 1 & 0 & 0 & 0 & 1 \end{array}\right] \sim \left[\begin{array}{ccc|ccc} 1 & 0 & 0 & -\tfrac{1}{2} & \tfrac{1}{2} & 1 \\ 0 & 1 & 0 & \tfrac{1}{2} & -\tfrac{1}{2} & 0 \\ 0 & 0 & 1 & 1 & 0 & -1 \end{array}\right]`,
          r`P^{-1} = \begin{bmatrix} -\tfrac{1}{2} & \tfrac{1}{2} & 1 \\ \tfrac{1}{2} & -\tfrac{1}{2} & 0 \\ 1 & 0 & -1 \end{bmatrix}`,
        ],
      },
      {
        title: '(iii) Reikna $BP$ og $[T]_{\\mathcal{B}} = P^{-1}BP$',
        text: 'Reiknum fyrst $BP$ (myndir grunnvigranna $T(\\mathbf{b}_1), T(\\mathbf{b}_2), T(\\mathbf{b}_3)$) og færum síðan yfir í $\\mathcal{B}$-hnit með $P^{-1}$:',
        tex: [
          r`BP = \begin{bmatrix} 2 & 1 & 2 \\ 0 & 3 & 2 \\ 1 & -1 & 1 \end{bmatrix}\begin{bmatrix} 1 & 1 & 1 \\ 1 & -1 & 1 \\ 1 & 1 & 0 \end{bmatrix} = \begin{bmatrix} 5 & 3 & 3 \\ 5 & -1 & 3 \\ 1 & 3 & 0 \end{bmatrix}`,
          r`[T]_{\mathcal{B}} = P^{-1}(BP) = \begin{bmatrix} -\tfrac{1}{2} & \tfrac{1}{2} & 1 \\ \tfrac{1}{2} & -\tfrac{1}{2} & 0 \\ 1 & 0 & -1 \end{bmatrix}\begin{bmatrix} 5 & 3 & 3 \\ 5 & -1 & 3 \\ 1 & 3 & 0 \end{bmatrix} = \begin{bmatrix} 1 & 1 & 0 \\ 0 & 2 & 0 \\ 4 & 0 & 3 \end{bmatrix}`,
        ],
        tip: {
          kind: 'exam',
          text: '**Flýtileið án brota:** Dálkar $[T]_{\\mathcal{B}}$ eru nákvæmlega $[T(\\mathbf{b}_j)]_{\\mathcal{B}}$, svo á prófi má einnig radðeyða $[P \\mid BP] \\sim [I_3 \\mid [T]_{\\mathcal{B}}]$ í einni lotu!',
        },
      },
    ],
    verification: {
      text: 'Snilldar sannreyning án allra brota: athugaðu að $P[T]_{\\mathcal{B}} = BP$ og $PP^{-1} = I_3$!',
      tex: [
        r`P[T]_{\mathcal{B}} = \begin{bmatrix} 1 & 1 & 1 \\ 1 & -1 & 1 \\ 1 & 1 & 0 \end{bmatrix}\begin{bmatrix} 1 & 1 & 0 \\ 0 & 2 & 0 \\ 4 & 0 & 3 \end{bmatrix} = \begin{bmatrix} 5 & 3 & 3 \\ 5 & -1 & 3 \\ 1 & 3 & 0 \end{bmatrix} = BP \;\checkmark`,
      ],
    },
  },
  {
    id: 'm3-hd7-p2',
    moduleId: 'mod3',
    pillLabel: 'Hnitaskipti í margliðurúmi P₂ (Heimadæmi 7 · Dæmi 2 / Prófmynstur)',
    source: 'STÆ107G · Heimadæmi 7 · Dæmi 2 / Prófmynstur',
    focus: 'Hnitaskipti í $\\mathbb{P}_2$ · almenna aðferðin',
    statement:
      'Látum $\\mathcal{S} = \\{1, x, x^2\\}$ vera staðalgrunninn í margliðurúminu $\\mathbb{P}_2$ og látum $\\mathcal{B} = \\{x^2,\\, (x-1)^2,\\, (x+1)^2\\}$.',
    statementTex: [
      r`\mathcal{S} = \{1, x, x^2\}, \qquad \mathcal{B} = \{x^2,\; (x-1)^2,\; (x+1)^2\}, \qquad p(x) = 2 + 4x + 3x^2`,
    ],
    parts: [
      '(1) Sýnið að $\\mathcal{B}$ sé grunnur fyrir $\\mathbb{P}_2$.',
      '(2) Finnið hnitaskiptafylkin $P_{\\mathcal{S}\\leftarrow\\mathcal{B}}$ og $P_{\\mathcal{B}\\leftarrow\\mathcal{S}}$.',
      '(3) Finnið $[p]_{\\mathcal{B}}$ fyrir margliðuna $p(x) = 2 + 4x + 3x^2$.',
    ],
    steps: [
      {
        title: 'Liða margliðurnar út og mynda $P_{\\mathcal{S}\\leftarrow\\mathcal{B}}$',
        text: 'Skrifum hverja grunn-margliðu í $\\mathcal{B}$ á staðalformi $\\{1, x, x^2\\}$ og setjum hnitavigrana sem dálka í $P_{\\mathcal{S}\\leftarrow\\mathcal{B}}$:',
        tex: [
          r`\begin{aligned} x^2 &= 0 + 0x + 1x^2 &&\longmapsto (0,\; 0,\; 1)^T \\ (x-1)^2 &= 1 - 2x + x^2 &&\longmapsto (1,\; -2,\; 1)^T \\ (x+1)^2 &= 1 + 2x + x^2 &&\longmapsto (1,\; 2,\; 1)^T \end{aligned}`,
          r`P_{\mathcal{S}\leftarrow\mathcal{B}} = \begin{bmatrix} 0 & 1 & 1 \\ 0 & -2 & 2 \\ 1 & 1 & 1 \end{bmatrix}`,
        ],
        tip: {
          kind: 'exam',
          text: 'Haltu fastri röð grunnsins $\\mathcal{S} = \\{1, x, x^2\\}$ (fastaliður efst, $x^2$ neðst) í öllum dálkum — algengasta villan er að snúa fyrstu og síðustu línu við í einni margliðu.',
        },
      },
      {
        title: '(1) Sýna að $\\mathcal{B}$ sé grunnur með ákveðu',
        text: 'Þróum $\\det P_{\\mathcal{S}\\leftarrow\\mathcal{B}}$ eftir fyrsta dálki (tvö núll efst!):',
        tex: [
          r`\det P_{\mathcal{S}\leftarrow\mathcal{B}} = 1 \cdot \det\begin{bmatrix} 1 & 1 \\ -2 & 2 \end{bmatrix} = 2 - (-2) = 4 \neq 0`,
        ],
        tip: {
          kind: 'theorem',
          text: 'Þar sem $\\dim \\mathbb{P}_2 = 3$ og $\\det \\neq 0$, eru margliðurnar $3$ línulega óháðar og mynda því grunn fyrir $\\mathbb{P}_2$.',
        },
      },
      {
        title: '(2) Finna $P_{\\mathcal{B}\\leftarrow\\mathcal{S}} = P_{\\mathcal{S}\\leftarrow\\mathcal{B}}^{-1}$ með Gauss-Jordan',
        text: 'Setjum upp aukna fylkið $[P_{\\mathcal{S}\\leftarrow\\mathcal{B}} \\mid I_3]$, víxlum $R_1 \\leftrightarrow R_3$ og eyðum í rudda stallagerð:',
        tex: [
          r`\left[\begin{array}{ccc|ccc} 0 & 1 & 1 & 1 & 0 & 0 \\ 0 & -2 & 2 & 0 & 1 & 0 \\ 1 & 1 & 1 & 0 & 0 & 1 \end{array}\right] \sim \left[\begin{array}{ccc|ccc} 1 & 0 & 0 & -1 & 0 & 1 \\ 0 & 1 & 0 & \tfrac{1}{2} & -\tfrac{1}{4} & 0 \\ 0 & 0 & 1 & \tfrac{1}{2} & \tfrac{1}{4} & 0 \end{array}\right]`,
          r`P_{\mathcal{B}\leftarrow\mathcal{S}} = \begin{bmatrix} -1 & 0 & 1 \\ \tfrac{1}{2} & -\tfrac{1}{4} & 0 \\ \tfrac{1}{2} & \tfrac{1}{4} & 0 \end{bmatrix}`,
        ],
      },
      {
        title: '(3) Reikna $[p]_{\\mathcal{B}}$ — og almenna prófuppskriftin fyrir $\\mathbb{P}_n$ og $M_{2\\times 2}$',
        text: 'Lestum $[p]_{\\mathcal{S}} = (2, 4, 3)^T$ úr $p(x) = 2 + 4x + 3x^2$ og margföldum frá vinstri með $P_{\\mathcal{B}\\leftarrow\\mathcal{S}}$:',
        tex: [
          r`[p]_{\mathcal{B}} = P_{\mathcal{B}\leftarrow\mathcal{S}}[p]_{\mathcal{S}} = \begin{bmatrix} -1 & 0 & 1 \\ \tfrac{1}{2} & -\tfrac{1}{4} & 0 \\ \tfrac{1}{2} & \tfrac{1}{4} & 0 \end{bmatrix}\begin{bmatrix} 2 \\ 4 \\ 3 \end{bmatrix} = \begin{bmatrix} -2 + 0 + 3 \\ 1 - 1 + 0 \\ 1 + 1 + 0 \end{bmatrix} = \begin{bmatrix} 1 \\ 0 \\ 2 \end{bmatrix}`,
        ],
        tip: {
          kind: 'exam',
          text: '**Almenna prófbrellan fyrir $\\mathbb{P}_n$ og $M_{2\\times 2}$:** Þegar unnið er utan $\\mathbb{R}^n$, breyttu öllum grunnstökum fyrst í hnitavigra m.t.t. staðalgrunns ($\\{1,x,x^2\\}$ eða $E_{ij}$), raðaðu þeim sem dálkum í $P$, athugaðu $\\det P \\neq 0$, notaðu Gauss-eyðingu eins og venjulega í $\\mathbb{R}^k$, og sannreyndu svo beint í upphaflega rúminu!',
        },
      },
    ],
    verification: {
      text: 'Stingdu $[p]_{\\mathcal{B}} = (1, 0, 2)^T$ beint inn í línulegu samantektina í $\\mathbb{P}_2$ og athugaðu $P_{\\mathcal{S}\\leftarrow\\mathcal{B}} P_{\\mathcal{B}\\leftarrow\\mathcal{S}} = I_3$:',
      tex: [
        r`1\cdot x^2 + 0\cdot(x - 1)^2 + 2\cdot(x + 1)^2 = x^2 + 2(x^2 + 2x + 1) = 2 + 4x + 3x^2 = p(x) \;\checkmark`,
        r`\begin{bmatrix} 0 & 1 & 1 \\ 0 & -2 & 2 \\ 1 & 1 & 1 \end{bmatrix}\begin{bmatrix} -1 & 0 & 1 \\ \tfrac{1}{2} & -\tfrac{1}{4} & 0 \\ \tfrac{1}{2} & \tfrac{1}{4} & 0 \end{bmatrix} = \begin{bmatrix} 1 & 0 & 0 \\ 0 & 1 & 0 \\ 0 & 0 & 1 \end{bmatrix} = I_3 \;\checkmark`,
      ],
    },
  },

  // ───────────────────────── Module 4 ─────────────────────────
  {
    id: 'm4-2018-d4',
    moduleId: 'mod4',
    pillLabel: 'Lokapróf 2018 · Dæmi 4 (Ekki hornalínugeranlegt)',
    source: 'STÆ107G · Des. 2018 · Dæmi 4 (20%)',
    focus: 'Margfeldni vs. vídd eiginrúms',
    statement: 'Gefið er fylkið',
    statementTex: [r`A = \begin{bmatrix} 1 & 2 & 4 \\ 0 & 1 & 2 \\ 0 & 0 & 3 \end{bmatrix}.`],
    parts: [
      '(a) Skilgreinið eiginvigur, eigingildi og kennimargliðu.',
      '(b) Finnið eigingildi og eiginvigra $A$.',
      '(c) Er $A$ hornalínugeranlegt?',
    ],
    steps: [
      {
        title: '(a) Skilgreiningar',
        text: '**Eiginvigur** $A$ er vigur $\\mathbf{v} \\neq \\mathbf{0}$ þannig að $A\\mathbf{v} = \\lambda\\mathbf{v}$ fyrir einhverja tölu $\\lambda$, sem kallast **eigingildi**. **Kennimargliðan** er $p(\\lambda) = \\det(A - \\lambda I)$.',
        tex: [r`A\mathbf{v} = \lambda \mathbf{v}, \quad \mathbf{v} \neq \mathbf{0}, \qquad p(\lambda) = \det(A - \lambda I)`],
        tip: { kind: 'exam', text: 'Skilyrðið $\\mathbf{v} \\neq \\mathbf{0}$ er lykilatriði — án þess missið þið stig á skilgreiningunni.' },
      },
      {
        title: '(b) Eigingildi af hornalínunni',
        text: '$A$ er efra þríhyrningsfylki, svo eigingildin eru hornalínustökin:',
        tex: [r`p(\lambda) = (1 - \lambda)^2(3 - \lambda) \;\Longrightarrow\; \lambda_1 = 1 \text{ (margfeldni 2)}, \quad \lambda_2 = 3 \text{ (margfeldni 1)}`],
        tip: { kind: 'theorem', text: 'Eigingildi þríhyrningsfylkis eru stökin á hornalínu þess.' },
      },
      {
        title: 'Eiginrúmið $E_1 = \\text{Nul}(A - I)$',
        tex: [
          r`A - I = \begin{bmatrix} 0 & 2 & 4 \\ 0 & 0 & 2 \\ 0 & 0 & 2 \end{bmatrix} \;\Rightarrow\; x_3 = 0, \; x_2 = 0, \; x_1 \text{ frjáls}`,
          r`E_1 = \text{Span}\left\{\begin{bmatrix} 1 \\ 0 \\ 0 \end{bmatrix}\right\}, \qquad \dim E_1 = 1`,
        ],
      },
      {
        title: 'Eiginrúmið $E_3 = \\text{Nul}(A - 3I)$',
        tex: [
          r`A - 3I = \begin{bmatrix} -2 & 2 & 4 \\ 0 & -2 & 2 \\ 0 & 0 & 0 \end{bmatrix} \;\Rightarrow\; x_2 = x_3, \; x_1 = 3x_3`,
          r`E_3 = \text{Span}\left\{\begin{bmatrix} 3 \\ 1 \\ 1 \end{bmatrix}\right\}`,
        ],
      },
      {
        title: '(c) Niðurstaða: ekki hornalínugeranlegt',
        text: '$\\dim E_1 = 1 < 2$ = margfeldni $\\lambda_1$. Samtals gefa eiginrúmin aðeins $1 + 1 = 2 < 3$ línulega óháða eiginvigra.',
        tex: [r`\dim E_1 + \dim E_3 = 2 < 3 \;\Longrightarrow\; A \text{ er ekki hornalínugeranlegt}`],
        tip: {
          kind: 'theorem',
          text: '$A$ ($n \\times n$) er hornalínugeranlegt þ.þ.a.a. það hafi $n$ línulega óháða eiginvigra, þ.e. $\\dim E_\\lambda$ = margfeldni $\\lambda$ fyrir öll $\\lambda$.',
        },
      },
    ],
    verification: {
      text: 'Margfaldið eiginvigrana inn í $A$ og athugið að út komi $\\lambda\\mathbf{v}$:',
      tex: [
        r`A\begin{bmatrix} 3 \\ 1 \\ 1 \end{bmatrix} = \begin{bmatrix} 3 + 2 + 4 \\ 1 + 2 \\ 3 \end{bmatrix} = \begin{bmatrix} 9 \\ 3 \\ 3 \end{bmatrix} = 3\begin{bmatrix} 3 \\ 1 \\ 1 \end{bmatrix} \;\checkmark \qquad A\begin{bmatrix} 1 \\ 0 \\ 0 \end{bmatrix} = 1\begin{bmatrix} 1 \\ 0 \\ 0 \end{bmatrix} \;\checkmark`,
      ],
    },
  },
  {
    id: 'm4-2016-d4',
    moduleId: 'mod4',
    pillLabel: 'Lokapróf 2016 · Dæmi 4 (Hornalínugeranlegt)',
    source: 'STÆ107G · Des. 2016 · Dæmi 4 (18%)',
    focus: '3 ólík eigingildi',
    statement: 'Finnið eigingildi og eiginvigra fylkisins hér að neðan. Er $A$ hornalínugeranlegt?',
    statementTex: [r`A = \begin{bmatrix} 4 & 0 & 1 \\ -2 & 1 & 0 \\ -2 & 0 & 1 \end{bmatrix}`],
    steps: [
      {
        title: 'Kennimargliðan — þróa eftir dálki 2',
        text: 'Dálkur 2 í $A - \\lambda I$ hefur tvö núll, svo við þróum ákveðuna eftir honum:',
        tex: [
          r`\det(A - \lambda I) = (1 - \lambda)\begin{vmatrix} 4 - \lambda & 1 \\ -2 & 1 - \lambda \end{vmatrix} = (1 - \lambda)\big[(4 - \lambda)(1 - \lambda) + 2\big]`,
          r`= (1 - \lambda)(\lambda^2 - 5\lambda + 6) = (1 - \lambda)(\lambda - 2)(\lambda - 3)`,
        ],
        tip: { kind: 'exam', text: 'Veljið alltaf línu eða dálk með flestum núllum — minni reikningur, færri villur.' },
      },
      {
        title: 'Eigingildin',
        tex: [r`\lambda_1 = 1, \qquad \lambda_2 = 2, \qquad \lambda_3 = 3`],
      },
      {
        title: 'Eiginvigrar: $\\text{Nul}(A - \\lambda I)$',
        tex: [
          r`\lambda = 1:\; \mathbf{v}_1 = \begin{bmatrix} 0 \\ 1 \\ 0 \end{bmatrix}, \qquad \lambda = 2:\; \mathbf{v}_2 = \begin{bmatrix} 1 \\ -2 \\ -2 \end{bmatrix}, \qquad \lambda = 3:\; \mathbf{v}_3 = \begin{bmatrix} 1 \\ -1 \\ -1 \end{bmatrix}`,
        ],
      },
      {
        title: 'Niðurstaða: hornalínugeranlegt',
        text: '$3 \\times 3$ fylki með **3 ólík eigingildi** hefur 3 línulega óháða eiginvigra, svo $A = PDP^{-1}$:',
        tex: [
          r`P = \begin{bmatrix} 0 & 1 & 1 \\ 1 & -2 & -1 \\ 0 & -2 & -1 \end{bmatrix}, \qquad D = \begin{bmatrix} 1 & 0 & 0 \\ 0 & 2 & 0 \\ 0 & 0 & 3 \end{bmatrix}`,
        ],
        tip: { kind: 'theorem', text: 'Eiginvigrar sem svara til ólíkra eigingilda eru línulega óháðir.' },
      },
    ],
    verification: {
      text: 'Athugið $A\\mathbf{v}_i = \\lambda_i\\mathbf{v}_i$ fyrir alla þrjá vigrana:',
      tex: [
        r`A\mathbf{v}_1 = \begin{bmatrix} 0 \\ 1 \\ 0 \end{bmatrix} = 1\,\mathbf{v}_1 \;\checkmark \quad A\mathbf{v}_2 = \begin{bmatrix} 2 \\ -4 \\ -4 \end{bmatrix} = 2\,\mathbf{v}_2 \;\checkmark \quad A\mathbf{v}_3 = \begin{bmatrix} 3 \\ -3 \\ -3 \end{bmatrix} = 3\,\mathbf{v}_3 \;\checkmark`,
      ],
    },
  },

  // ───────────────────────── Module 5 ─────────────────────────
  {
    id: 'm5-2018-d5',
    moduleId: 'mod5',
    pillLabel: 'Lokapróf 2018 · Dæmi 5 (Gram-Schmidt & W⊥)',
    source: 'STÆ107G · Des. 2018 · Dæmi 5 (20%)',
    focus: 'Gram-Schmidt · fyllirúm',
    statement: 'Látum $W = \\text{Span}\\{(1, 1, 2),\\, (3, -1, 2)\\} \\subseteq \\mathbb{R}^3$.',
    parts: [
      '(a) Skilgreinið hornréttan grunn og þverstaðlaðan grunn.',
      '(b) Finnið hornréttan grunn fyrir $W$.',
      '(c) Lýsið $W^\\perp$ og finnið grunn fyrir það.',
    ],
    steps: [
      {
        title: '(a) Skilgreiningar',
        text: 'Grunnur $\\{\\mathbf{u}_1, \\dots, \\mathbf{u}_p\\}$ er **hornréttur** ef $\\mathbf{u}_i \\cdot \\mathbf{u}_j = 0$ fyrir öll $i \\neq j$, og **þverstaðlaður** ef hann er auk þess úr einingarvigrum, $\\|\\mathbf{u}_i\\| = 1$.',
      },
      {
        title: '(b) Gram-Schmidt',
        text: 'Tökum $\\mathbf{v}_1 = \\mathbf{x}_1 = (1, 1, 2)$, þá er $\\mathbf{v}_1 \\cdot \\mathbf{v}_1 = 6$ og $\\mathbf{x}_2 \\cdot \\mathbf{v}_1 = 3 - 1 + 4 = 6$:',
        tex: [
          r`\mathbf{v}_2 = \mathbf{x}_2 - \frac{\mathbf{x}_2 \cdot \mathbf{v}_1}{\mathbf{v}_1 \cdot \mathbf{v}_1}\mathbf{v}_1 = \begin{bmatrix} 3 \\ -1 \\ 2 \end{bmatrix} - \frac{6}{6}\begin{bmatrix} 1 \\ 1 \\ 2 \end{bmatrix} = \begin{bmatrix} 2 \\ -2 \\ 0 \end{bmatrix}`,
        ],
        tip: { kind: 'theorem', text: 'Hornréttur grunnur fyrir $W$: $\\{(1, 1, 2),\\, (2, -2, 0)\\}$.' },
      },
      {
        title: '(c) Fyllirúmið $W^\\perp$',
        text: '$\\mathbf{x} \\in W^\\perp$ þ.þ.a.a. $\\mathbf{x}$ sé hornréttur á báða grunnvigrana:',
        tex: [
          r`\begin{aligned} x_1 + x_2 + 2x_3 &= 0 \\ 2x_1 - 2x_2 &= 0 \end{aligned} \;\Longrightarrow\; x_2 = x_1, \; x_3 = -x_1`,
          r`W^\perp = \text{Span}\left\{\begin{bmatrix} 1 \\ 1 \\ -1 \end{bmatrix}\right\}`,
        ],
        tip: {
          kind: 'theorem',
          text: '$W$ er slétta gegnum $\\mathbf{0}$ í $\\mathbb{R}^3$, svo $W^\\perp$ er lína (normallína sléttunnar): $\\dim W + \\dim W^\\perp = 3$.',
        },
      },
    ],
    verification: {
      text: 'Athugið hornréttina með innfeldum — líka við **upphaflega** vigurinn $(3, -1, 2)$:',
      tex: [
        r`\mathbf{v}_1 \cdot \mathbf{v}_2 = 2 - 2 + 0 = 0 \;\checkmark`,
        r`(1, 1, -1) \cdot (1, 1, 2) = 1 + 1 - 2 = 0 \;\checkmark \qquad (1, 1, -1) \cdot (3, -1, 2) = 3 - 1 - 2 = 0 \;\checkmark`,
      ],
    },
  },
  {
    id: 'm5-hd11-d2',
    moduleId: 'mod5',
    pillLabel: 'Heimadæmi 11 · Dæmi 2 (Minnstu fervik)',
    source: 'STÆ107G · Heimadæmi 11 · Dæmi 2',
    focus: 'Normaljöfnur · ofanvarp',
    statement:
      'Finnið minnstu fervika lausn $\\hat{\\mathbf{x}}$ á hneppinu hér að neðan og notið hana til að finna ofanvarp $\\hat{\\mathbf{b}}$ vigursins $\\mathbf{b} = (1, 4, 3)^T$ á $W = \\text{Span}\\{(1, 1, 2)^T,\\, (1, -3, 1)^T\\}$.',
    statementTex: [r`\begin{aligned} x_1 + x_2 &= 1 \\ x_1 - 3x_2 &= 4 \\ 2x_1 + x_2 &= 3 \end{aligned}`],
    steps: [
      {
        title: 'Normaljöfnurnar $A^TA\\hat{\\mathbf{x}} = A^T\\mathbf{b}$',
        tex: [
          r`A = \begin{bmatrix} 1 & 1 \\ 1 & -3 \\ 2 & 1 \end{bmatrix}, \quad \mathbf{b} = \begin{bmatrix} 1 \\ 4 \\ 3 \end{bmatrix}, \qquad A^TA = \begin{bmatrix} 6 & 0 \\ 0 & 11 \end{bmatrix}, \quad A^T\mathbf{b} = \begin{bmatrix} 11 \\ -8 \end{bmatrix}`,
        ],
      },
      {
        title: '$A^TA$ er hornalínufylki!',
        text: 'Utanhornalínustakið er $\\mathbf{a}_1 \\cdot \\mathbf{a}_2 = 1 - 3 + 2 = 0$ — dálkar $A$ eru **hornréttir**, svo hneppið klofnar:',
        tex: [r`6\hat{x}_1 = 11, \quad 11\hat{x}_2 = -8 \;\Longrightarrow\; \hat{\mathbf{x}} = \begin{bmatrix} \dfrac{11}{6} \\[6pt] -\dfrac{8}{11} \end{bmatrix}`],
        tip: { kind: 'exam', text: 'Athugið alltaf hvort dálkarnir séu hornréttir — þá sparast öll línuafoxun.' },
      },
      {
        title: 'Ofanvarpið $\\hat{\\mathbf{b}} = A\\hat{\\mathbf{x}}$',
        tex: [
          r`\hat{\mathbf{b}} = \frac{11}{6}\begin{bmatrix} 1 \\ 1 \\ 2 \end{bmatrix} - \frac{8}{11}\begin{bmatrix} 1 \\ -3 \\ 1 \end{bmatrix} = \frac{1}{66}\begin{bmatrix} 73 \\ 265 \\ 194 \end{bmatrix}`,
        ],
        tip: { kind: 'theorem', text: 'Með hornréttum grunni er $\\hat{\\mathbf{b}} = \\frac{\\mathbf{b}\\cdot\\mathbf{a}_1}{\\mathbf{a}_1\\cdot\\mathbf{a}_1}\\mathbf{a}_1 + \\frac{\\mathbf{b}\\cdot\\mathbf{a}_2}{\\mathbf{a}_2\\cdot\\mathbf{a}_2}\\mathbf{a}_2$ — sömu stuðlar!' },
      },
    ],
    verification: {
      text: 'Leifin $\\mathbf{b} - \\hat{\\mathbf{b}}$ verður að vera hornrétt á báða dálka $A$, þ.e. $A^T(\\mathbf{b} - A\\hat{\\mathbf{x}}) = \\mathbf{0}$:',
      tex: [
        r`\mathbf{b} - \hat{\mathbf{b}} = \frac{1}{66}\begin{bmatrix} 66 - 73 \\ 264 - 265 \\ 198 - 194 \end{bmatrix} = \frac{1}{66}\begin{bmatrix} -7 \\ -1 \\ 4 \end{bmatrix}`,
        r`(-7, -1, 4)\cdot(1, 1, 2) = -7 - 1 + 8 = 0 \;\checkmark \qquad (-7, -1, 4)\cdot(1, -3, 1) = -7 + 3 + 4 = 0 \;\checkmark`,
      ],
    },
  },
];

export function getExamExamples(moduleId: ModuleId): ExamExample[] {
  return EXAM_EXAMPLES.filter((e) => e.moduleId === moduleId);
}
