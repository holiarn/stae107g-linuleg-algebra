import type { QuizQuestion } from '../components/ModuleShell';

export const MODULE_1_QUESTIONS: QuizQuestion[] = [
  {
    id: 'm1_q1',
    type: 'mcq',
    question:
      'Geta þrír vigrar $\\mathbf{v}_1, \\mathbf{v}_2, \\mathbf{v}_3$ í $\\mathbb{R}^4$ spannað allt rúmið $\\mathbb{R}^4$?',
    options: [
      'Já, ef vigrarnir eru línulega óháðir',
      'Nei, $4 \\times 3$ fylki getur í mesta lagi haft $3$ vendistök og getur því ekki haft vendistak í hverri línu',
      'Já, ef ákveðan $\\det(A) \\neq 0$',
      'Aðeins ef núllvigurinn $\\mathbf{0}$ er ekki á meðal vigranna',
    ],
    correctIndex: 1,
    explanation:
      'Til að dálkar fylkis $A$ af stærð $4 \\times 3$ spanni allt $\\mathbb{R}^4$ þarf $A$ að hafa vendistak í *hverri einustu línu* (4 línur). En þar sem dálkarnir eru aðeins 3 geta vendistökin í mesta lagi orðið 3 ($\\text{rank } A \\le 3 < 4$). Því geta 3 vigrar í mesta lagi spannað 3-vítt hlutrúm í $\\mathbb{R}^4$.',
    theoremRef:
      'Setning 4 í kafla 1.4: Dálkar $m \\times n$ fylkis $A$ spanna $\\mathbb{R}^m \\iff A$ hefur vendistak í sérhverri línu (krefst $n \\ge m$).',
  },
  {
    id: 'm1_q2',
    type: 'mcq',
    question:
      'Fyrir hvaða gildi á fastanum $h$ eru vigrarnir $\\mathbf{v}_1 = (1, 2, 3)$, $\\mathbf{v}_2 = (3, 7, 8)$ og $\\mathbf{v}_3 = (1, 1, h)$ línulega háðir?',
    options: ['$h = 0$', '$h = 2$', '$h = 4$', '$h = -4$'],
    correctIndex: 2,
    explanation:
      'Setjum vigrana sem dálka í $3 \\times 3$ fylki og beitum línureikningi: $R_2 \\leftarrow R_2 - 2R_1$ gefur $[0, 1, -1]$ og $R_3 \\leftarrow R_3 - 3R_1$ gefur $[0, -1, h - 3]$. Loks gefur $R_3 \\leftarrow R_3 + R_2$ neðstu línuna $[0, 0, h - 4]$. Vigrarnir eru línulega háðir þá og því aðeins að þriðji dálkurinn missi vendistakið sitt, þ.e. þegar $h - 4 = 0 \\iff h = 4$ (þá er $\\mathbf{v}_3 = 4\\mathbf{v}_1 - \\mathbf{v}_2$).',
    theoremRef:
      'Skilgreining á línulegu óhæði (Kafli 1.7): $n$ vigrar í $\\mathbb{R}^n$ eru línulega háðir $\\iff$ færri en $n$ vendistök ($\\det A = 0$).',
  },
  {
    id: 'm1_q3',
    type: 'mcq',
    question:
      'Ef aukna fylkið $[A \\mid \\mathbf{b}]$ hefur vendistak í síðasta (hægri) dálkinum eftir Gauss-eyðingu, hvað þýðir það rúmfræðilega?',
    options: [
      'Vigurinn $\\mathbf{b}$ liggur í spanninu $\\text{Col } A$ og lausnin er einkvæm',
      'Jöfnuhneppið hefur óendanlega margar lausnir',
      'Vigurinn $\\mathbf{b}$ liggur EKKI í spanninu $\\text{Col } A$ og jafnan $A\\mathbf{x} = \\mathbf{b}$ er ósamkvæm',
      'Dálkar fylkisins $A$ eru endilega línulega óháðir',
    ],
    correctIndex: 2,
    explanation:
      'Vendistak í síðasta dálki $[A \\mid \\mathbf{b}]$ svarar til línu af gerðinni $[0 \\;\\; 0 \\; \\dots \\; 0 \\mid 1]$, þ.e. $0 = 1$, sem er mótsögn. Rúmfræðilega þýðir þetta að engar vigtir $x_1, \\dots, x_n$ eru til þannig að $x_1\\mathbf{a}_1 + \\dots + x_n\\mathbf{a}_n = \\mathbf{b}$, svo $\\mathbf{b} \\notin \\text{Span}\\{\\mathbf{a}_1, \\dots, \\mathbf{a}_n\\} = \\text{Col } A$.',
    theoremRef:
      'Tilvistar- og einkvæmnisetningin (Setning 2 í kafla 1.2) & tengsl við $\\text{Col } A$ (Kafli 1.3–1.4).',
  },
  {
    id: 'm1_q4',
    type: 'tf',
    question:
      'Satt eða ósatt: Ef mengi af vigrum er línulega háð má alltaf fjarlægja einn vigur úr menginu án þess að breyta spanninu.',
    options: ['Satt', 'Ósatt'],
    correctIndex: 0,
    explanation:
      'Satt! Ef mengi $S = \\{\\mathbf{v}_1, \\dots, \\mathbf{v}_p\\}$ er línulega háð, þá er annaðhvort $S = \\{\\mathbf{0}\\}$ (þar sem $\\text{Span}(\\emptyset) = \\{\\mathbf{0}\\}$) eða a.m.k. einn vigur $\\mathbf{v}_j$ í $S$ er línuleg samantekt hinna vigranna. Ef slíkur óþarfur vigur $\\mathbf{v}_j$ er fjarlægður helst spannið $\\text{Span}(S)$ nákvæmlega óbreytt!',
    theoremRef:
      'Setningin um spannandi mengi (Spanning Set Theorem, Setning 5 í kafla 4.3).',
  },
];

export const MODULE_2_QUESTIONS: QuizQuestion[] = [
  {
    id: 'm2_q1',
    type: 'mcq',
    question:
      'Látum $A$ vera $3 \\times 3$ fylki með $\\det(A) = 5$. Fylkið $B$ fæst úr $A$ með því að leggja línu 1 við línu 2 ($R_2 \\leftarrow R_2 + R_1$) og margfalda síðan línu 3 með $2$ ($R_3 \\leftarrow 2R_3$). Hver er ákveðan $\\det(B)$?',
    options: ['$5$', '$6$', '$10$', '$40$'],
    correctIndex: 2,
    explanation:
      'Að leggja margfeldi einnar línu við aðra línu breytir EKKI ákveðunni (hún helst $5$). Að margfalda eina línu með fastanum $k = 2$ margfaldar ákveðuna með $2$ (ath. ekki $2^3$, því aðeins ein lína var margfölduð!). Því er $\\det(B) = 2 \\cdot 5 = 10$.',
    theoremRef:
      'Áhrif línureikningsaðgerða á ákveður (Setning 3 í kafla 3.2 — sígilt lokaprófsdæmi úr STÆ107G 2016).',
  },
  {
    id: 'm2_q2',
    type: 'tf',
    question:
      'Satt eða ósatt: Línuleg vörpun $T: \\mathbb{R}^n \\to \\mathbb{R}^m$ er átæk (onto) ef og aðeins ef kjarni hennar er $\\{\\mathbf{0}\\}$.',
    options: ['Satt', 'Ósatt'],
    correctIndex: 1,
    explanation:
      'Ósatt! Skilyrðið $\\ker(T) = \\text{Nul } A = \\{\\mathbf{0}\\}$ er nauðsynlegt og nægjanlegt skilyrði fyrir því að $T$ sé **eintæk** (one-to-one / vendistak í hverjum dálki), EKKI átæk. Vörpunin $T$ er **átæk** þá og því aðeins að myndmengið $\\text{Col } A = \\mathbb{R}^m$ (vendistak í hverri línu). (Aðeins þegar $m = n$ haldast eintækni og átækni í hendur.)',
    theoremRef:
      'Setningar 11 og 12 í kafla 1.9: Eintækni ($\\text{Nul } A = \\{\\mathbf{0}\\}$) gegn átækni ($\\text{Col } A = \\mathbb{R}^m$).',
  },
  {
    id: 'm2_q3',
    type: 'mcq',
    question:
      'Ef $A$ er $3 \\times 5$ fylki og $\\text{rank } A = 2$, hver er þá vídd kjarnarúmsins $\\text{nullity } A = \\dim(\\text{Nul } A)$?',
    options: ['$1$', '$2$', '$3$', '$5$'],
    correctIndex: 2,
    explanation:
      'Samkvæmt Víddarsetningunni (Rank-Nullity Theorem) er summa stigs ($\\text{rank } A$, fjöldi vendidálka) og víddar kjarnarúms ($\\dim \\text{Nul } A$, fjöldi frjálsra breyta) alltaf jöfn heildarfjölda **dálka** $n$. Hér er $n = 5$ og $\\text{rank } A = 2$, svo $\\dim(\\text{Nul } A) = 5 - 2 = 3$.',
    theoremRef:
      'Víddarsetningin / Rank-Nullity setningin (Setning 14 í kafla 4.6): $\\text{rank } A + \\dim \\text{Nul } A = n$.',
  },
  {
    id: 'm2_q4',
    type: 'mcq',
    question:
      'Hver er rúmfræðileg merking þess að $\\det(A) = 0$ fyrir $n \\times n$ ferningsfylki $A$?',
    options: [
      'Vörpunin $T(\\mathbf{x}) = A\\mathbf{x}$ varðveitir rúmmál en snýr við stefnu (speglun)',
      'Dálkar $A$ eru línulega háðir, $A$ kremur $\\mathbb{R}^n$ niður í lægri vídd (rúmmál $= 0$) og $A$ er ekki andhverfanlegt',
      'Fylkið $A$ verður endilega að vera núllfylkið $0$',
      'Vörpunin $T(\\mathbf{x}) = A\\mathbf{x}$ er bæði eintæk og átæk',
    ],
    correctIndex: 1,
    explanation:
      'Rúmmálsskölunarstuðull línulegrar vörpunar í $\\mathbb{R}^n$ er $|\\det A|$. Þegar $\\det(A) = 0$ verður $n$-rúmmál myndar einingarteningsins núll: rúmið fellur saman í hlutrúm $\\text{Col } A$ af lægri vídd, ótómt kjarnarúm $\\text{Nul } A \\neq \\{\\mathbf{0}\\}$ myndast sem kremst í $\\mathbf{0}$, dálkarnir eru línulega háðir og $A^{-1}$ er ekki til.',
    theoremRef:
      'Setningin um andhverfanleg fylki (Kafli 2.3 & 3.2) og rúmmálstúlkun ákveðu (Setning 10 í kafla 3.3).',
  },
];

export const MODULE_3_QUESTIONS: QuizQuestion[] = [
  {
    id: 'm3_q1',
    type: 'mcq',
    question:
      'Hvers vegna er mengið $W = \\{(x_1, x_2) \\in \\mathbb{R}^2 \\mid x_1^2 - x_2^2 = 0\\}$ EKKI hlutrúm í $\\mathbb{R}^2$?',
    options: [
      'Vegna þess að núllvigurinn $(0, 0)$ er ekki í $W$',
      'Vegna þess að $W$ er ekki lokað undir margföldun með fastatölu $c \\in \\mathbb{R}$',
      'Vegna þess að $W$ er ekki lokað undir vigursamlagningu: t.d. eru $(1, 1) \\in W$ og $(1, -1) \\in W$, en $(1, 1) + (1, -1) = (2, 0) \\notin W$',
      'Vegna þess að jafnan inniheldur mínusmerki',
    ],
    correctIndex: 2,
    explanation:
      'Jafnan $x_1^2 - x_2^2 = (x_1 - x_2)(x_1 + x_2) = 0$ lýsir tveimur krosslínum um núllpunkt ($x_2 = x_1$ og $x_2 = -x_1$). Bæði $(0,0) \\in W$ og $c\\mathbf{u} \\in W$ halda! Hins vegar, ef við tökum $\\mathbf{u} = (1, 1)$ á annarri línunni og $\\mathbf{v} = (1, -1)$ á hinni, þá er summan $\\mathbf{u} + \\mathbf{v} = (2, 0)$, og $2^2 - 0^2 = 4 \\neq 0$, svo $\\mathbf{u} + \\mathbf{v} \\notin W$. Eitt gagndæmi dugar á prófi!',
    theoremRef:
      'Skilgreining hlutrúms (Kafli 4.1 — lokaprófsdæmi úr STÆ107G 2018).',
  },
  {
    id: 'm3_q2',
    type: 'tf',
    question:
      'Satt eða ósatt: Sérhvert mengi sem spannar $\\mathbb{R}^n$ er grunnur fyrir $\\mathbb{R}^n$.',
    options: ['Satt', 'Ósatt'],
    correctIndex: 1,
    explanation:
      'Ósatt! Grunnur fyrir $\\mathbb{R}^n$ þarf að uppfylla **tvö** skilyrði: mengið verður bæði að spanna $\\mathbb{R}^n$ OG vera **línulega óháð** (þ.e. innihalda nákvæmlega $n$ línulega óháða vigra). Til dæmis spanna $4$ vigrar í $\\mathbb{R}^3$ oft allt $\\mathbb{R}^3$, en þeir eru alltaf línulega háðir og mynda því aldrei grunn.',
    theoremRef:
      'Skilgreining grunns (Kafli 4.3) & Grunnsetningin (Basis Theorem, Setning 12 í kafla 4.5).',
  },
  {
    id: 'm3_q3',
    type: 'mcq',
    question:
      'Hver er vídd margliðurúmsins $\\mathbb{P}_3$ (rúm allra margliða af stigi í mesta lagi $3$)?',
    options: ['$2$', '$3$', '$4$', 'Óendanleg'],
    correctIndex: 2,
    explanation:
      'Almenn margliða í $\\mathbb{P}_3$ hefur formið $p(t) = a_0 + a_1 t + a_2 t^2 + a_3 t^3$. Staðalgrunnurinn fyrir $\\mathbb{P}_3$ er $\\mathcal{B} = \\{1, t, t^2, t^3\\}$, sem inniheldur **4** línulega óháðar margliður (ekki gleyma fastaliðnum $1 = t^0$!). Því er $\\dim(\\mathbb{P}_3) = 4$ (og almennt $\\dim(\\mathbb{P}_n) = n + 1$).',
    theoremRef:
      'Vídd vigurrúms og staðalgrunnur $\\mathbb{P}_n$ (Kafli 4.3 & 4.5: $\\dim \\mathbb{P}_n = n + 1$).',
  },
  {
    id: 'm3_q4',
    type: 'mcq',
    question:
      'Gefinn er grunnur $\\mathcal{B} = \\{\\mathbf{b}_1, \\mathbf{b}_2\\}$ fyrir $\\mathbb{R}^2$ og $\\mathcal{B}$-hnitavigurinn $[\\mathbf{x}]_{\\mathcal{B}} = \\begin{bmatrix} c_1 \\\\ c_2 \\end{bmatrix}$. Hver er þá vigurinn $\\mathbf{x}$ í venjulegum hnitum?',
    options: [
      '$\\mathbf{x} = P_{\\mathcal{B}}^{-1} \\begin{bmatrix} c_1 \\\\ c_2 \\end{bmatrix}$',
      '$\\mathbf{x} = c_1 \\mathbf{b}_1 + c_2 \\mathbf{b}_2 = P_{\\mathcal{B}} [\\mathbf{x}]_{\\mathcal{B}}$',
      '$\\mathbf{x} = \\begin{bmatrix} \\mathbf{x} \\cdot \\mathbf{b}_1 \\\\ \\mathbf{x} \\cdot \\mathbf{b}_2 \\end{bmatrix}$',
      '$\\mathbf{x} = (c_1 + c_2)(\\mathbf{b}_1 + \\mathbf{b}_2)$',
    ],
    correctIndex: 1,
    explanation:
      'Samkvæmt skilgreiningu á $\\mathcal{B}$-hnitum segja tölurnar $c_1, c_2$ hversu mörg skref við förum eftir grunnvigrunum $\\mathbf{b}_1$ og $\\mathbf{b}_2$: $\\mathbf{x} = c_1 \\mathbf{b}_1 + c_2 \\mathbf{b}_2$. Í fylkjaformi með $P_{\\mathcal{B}} = \\begin{bmatrix} \\mathbf{b}_1 & \\mathbf{b}_2 \\end{bmatrix}$ er þetta einfaldlega margföldunin $\\mathbf{x} = P_{\\mathcal{B}}[\\mathbf{x}]_{\\mathcal{B}}$. (Andhverfan $P_{\\mathcal{B}}^{-1}$ er notuð í hina áttina: $[\\mathbf{x}]_{\\mathcal{B}} = P_{\\mathcal{B}}^{-1}\\mathbf{x}$.)',
    theoremRef:
      'Skilgreining $\\mathcal{B}$-hnita og hnitaskiptafylkisins $P_{\\mathcal{B}}$ (Kafli 4.4).',
  },
];

export const MODULE_4_QUESTIONS: QuizQuestion[] = [
  {
    id: 'm4_q1',
    type: 'mcq',
    question:
      'Látum $A$ vera $3 \\times 3$ fylki með kennimargliðu $\\det(A - \\lambda I) = -(\\lambda - 2)^2(\\lambda + 1)$. Hvert af eftirfarandi skilyrðum er nauðsynlegt og nægjanlegt til að $A$ sé hornalínugeranlegt ($A = PDP^{-1}$)?',
    options: [
      '$\\dim \\text{Nul}(A - 2I) = 2$',
      '$\\det(A) \\neq 0$',
      '$\\dim \\text{Nul}(A + I) = 2$',
      'Fylkið $A$ þarf að vera þríhyrningsfylki',
    ],
    correctIndex: 0,
    explanation:
      'Eigingildin eru $\\lambda_1 = 2$ (með algebrulega margfeldni $2$) og $\\lambda_2 = -1$ (með algebrulega margfeldni $1$). Fyrir einfalt eigingildi er rúmfræðileg margfeldni alltaf $1$, svo $\\dim \\text{Nul}(A + I) = 1$ gildir sjálfkrafa. Fylki er hornalínugeranlegt þá og því aðeins að rúmfræðileg margfeldni jafnist á við algebrulega margfeldni fyrir hvert eigingildi, sem krefst þess nákvæmlega að $\\dim \\text{Nul}(A - 2I) = 2$. (Athugaðu einnig að andhverfanleiki $\\det A \\neq 0$ og hornalínugeranleiki eru tvö óháð hugtök!)',
    theoremRef:
      'Hornalínugeringarsetningin (Setning 5 & 7 í kafla 5.3): Fylki af stærð $n \\times n$ er hornalínugeranlegt $\\iff$ summa vídda eiginrúmanna er jöfn $n$.',
  },
  {
    id: 'm4_q2',
    type: 'tf',
    question:
      'Satt eða ósatt: Ef $A$ er raungilt samhverft $n \\times n$ fylki ($A^T = A$) og $\\mathbf{v}_1, \\mathbf{v}_2$ eru eiginvigrar sem svara til ólíkra eigingilda $\\lambda_1 \\neq \\lambda_2$, þá gildir alltaf $\\mathbf{v}_1 \\cdot \\mathbf{v}_2 = 0$.',
    options: ['Satt', 'Ósatt'],
    correctIndex: 0,
    explanation:
      'Satt! Vegna þess að $A^T = A$ gildir $\\lambda_1 (\\mathbf{v}_1 \\cdot \\mathbf{v}_2) = (A\\mathbf{v}_1) \\cdot \\mathbf{v}_2 = (A\\mathbf{v}_1)^T \\mathbf{v}_2 = \\mathbf{v}_1^T A^T \\mathbf{v}_2 = \\mathbf{v}_1 \\cdot (A\\mathbf{v}_2) = \\lambda_2 (\\mathbf{v}_1 \\cdot \\mathbf{v}_2)$. Þar sem $\\lambda_1 \\neq \\lambda_2$ hlýtur $(\\lambda_1 - \\lambda_2)(\\mathbf{v}_1 \\cdot \\mathbf{v}_2) = 0$ að gefa $\\mathbf{v}_1 \\cdot \\mathbf{v}_2 = 0$. Eiginvigrar ólíkra eigingilda samhverfs fylkis eru því sjálfkrafa hornréttir.',
    theoremRef:
      'Setning 1 í kafla 7.1 og Rófsetningin (Spectral Theorem, Setning 3 í kafla 7.1).',
  },
  {
    id: 'm4_q3',
    type: 'mcq',
    question:
      'Á prófi finnur nemandi vigur $\\mathbf{v} = \\begin{bmatrix} 1 \\\\ -2 \\end{bmatrix}$ og heldur því fram að hann sé eiginvigur fylkisins $A = \\begin{bmatrix} 4 & 1 \\\\ 2 & 3 \\end{bmatrix}$. Hvernig er fljótlegast að sannreyna þetta án þess að leysa kennijöfnuna upp á nýtt?',
    options: [
      'Reikna $A\\mathbf{v}$ beint og athuga hvort útkoman sé fastamargfeldi $\\lambda \\mathbf{v}$ (og $\\mathbf{v} \\neq \\mathbf{0}$)',
      'Reikna ákveðuna $\\det(A)$ og athuga hvort hún sé jákvæð',
      'Kanna hvort $\\mathbf{v} \\cdot (A\\mathbf{v}) = 0$',
      'Finna andhverfuna $A^{-1}$ með Gauss-Jordan eyðingu',
    ],
    correctIndex: 0,
    explanation:
      'Skilgreining eiginvigurs er $A\\mathbf{v} = \\lambda \\mathbf{v}$ með $\\mathbf{v} \\neq \\mathbf{0}$. Hér gefur bein margföldun $A\\mathbf{v} = \\begin{bmatrix} 4(1) + 1(-2) \\\\ 2(1) + 3(-2) \\end{bmatrix} = \\begin{bmatrix} 2 \\\\ -4 \\end{bmatrix} = 2 \\begin{bmatrix} 1 \\\\ -2 \\end{bmatrix} = 2\\mathbf{v}$. Þar með er bæði staðfest á 5 sekúndum að $\\mathbf{v}$ er eiginvigur OG að samsvarandi eigingildi er $\\lambda = 2$.',
    theoremRef:
      'Skilgreining eigingildis og eiginvigurs (Kafli 5.1): $A\\mathbf{v} = \\lambda \\mathbf{v}$, $\\mathbf{v} \\neq \\mathbf{0}$.',
  },
  {
    id: 'm4_q4',
    type: 'mcq',
    question:
      'Hvað segir Rófsetningin (Spectral Theorem) um sérhvert raungilt $n \\times n$ fylki $A$ sem uppfyllir $A^T = A$?',
    options: [
      '$A$ hefur eingöngu rauneigingildi og er þverhornalínugeranlegt: $A = PDP^T$ þar sem $P^T P = I$',
      '$A$ er alltaf andhverfanlegt og öll eigingildi þess eru ströng-jákvæð ($\\lambda_i > 0$)',
      '$A$ hefur alltaf $n$ ólík eigingildi',
      'Eiginvigrar $A$ eru alltaf staðalgrunnvigrarnir $\\mathbf{e}_1, \\dots, \\mathbf{e}_n$',
    ],
    correctIndex: 0,
    explanation:
      'Rófsetningin tryggir að sérhvert raungilt samhverft fylki hafi $n$ rauneigingildi (talin með margfeldni), að rúmfræðileg margfeldni jafnist alltaf á við algebrulega margfeldni, og að til sé þverstaðlaður grunnur eiginvigra fyrir $\\mathbb{R}^n$. Því má skrifa $A = PDP^{-1} = PDP^T$. Athugaðu að samhverft fylki má vel hafa margföld eigingildi (eins og $\\lambda = 3$ í 3D dæminu okkar) eða eigingildið $0$.',
    theoremRef:
      'Rófsetningin fyrir samhverf fylki (Setning 3 í kafla 7.1): $A$ er þverhornalínugeranlegt $\\iff A^T = A$.',
  },
];

export const MODULE_5_QUESTIONS: QuizQuestion[] = [
  {
    id: 'm5_q1',
    type: 'mcq',
    question:
      'Látum $W$ vera hlutrúm í $\\mathbb{R}^n$ og $\\hat{\\mathbf{b}} = \\text{proj}_W \\mathbf{b}$ vera hornrétt ofanvarp vigursins $\\mathbf{b}$ á $W$. Hvað gildir alltaf um skekkjuvigurinn $\\mathbf{z} = \\mathbf{b} - \\hat{\\mathbf{b}}$?',
    options: [
      '$\\mathbf{z} \\in W^\\perp$, þ.e. $\\mathbf{z} \\cdot \\mathbf{w} = 0$ fyrir alla vigra $\\mathbf{w} \\in W$',
      '$\\mathbf{z} \\in W$ og $\\mathbf{z} \\cdot \\mathbf{b} = 0$',
      '$\\|\\mathbf{z}\\| = \\|\\hat{\\mathbf{b}}\\|$',
      '$\\mathbf{z} = \\mathbf{0}$ fyrir sérhvert $\\mathbf{b} \\in \\mathbb{R}^n$',
    ],
    correctIndex: 0,
    explanation:
      'Samkvæmt Setningunni um hornrétta liðun má rita sérhvern vigur $\\mathbf{b} \\in \\mathbb{R}^n$ á ótvíræðan hátt sem $\\mathbf{b} = \\hat{\\mathbf{b}} + \\mathbf{z}$ þar sem $\\hat{\\mathbf{b}} \\in W$ og $\\mathbf{z} \\in W^\\perp$. Þar með stendur $\\mathbf{z} = \\mathbf{b} - \\hat{\\mathbf{b}}$ hornrétt á alla vigra í hlutrúminu $W$ (þar á meðal $\\hat{\\mathbf{b}}$ sjálfan), sem gerir $\\hat{\\mathbf{b}}$ að næsta punkti í $W$ við $\\mathbf{b}$.',
    theoremRef:
      'Setningin um hornrétta liðun og Setningin um bestu nálgun (Setningar 8 og 9 í kafla 6.3).',
  },
  {
    id: 'm5_q2',
    type: 'mcq',
    question:
      'Gefnir eru línulega óháðir vigrar $\\mathbf{x}_1, \\mathbf{x}_2$ í $\\mathbb{R}^3$. Í Gram-Schmidt aðferðinni setjum við $\\mathbf{v}_1 = \\mathbf{x}_1$. Hver er rétta formúlan fyrir næsta þverstæða vigur $\\mathbf{v}_2$?',
    options: [
      '$\\mathbf{v}_2 = \\mathbf{x}_2 - \\dfrac{\\mathbf{x}_2 \\cdot \\mathbf{v}_1}{\\mathbf{v}_1 \\cdot \\mathbf{v}_1}\\,\\mathbf{v}_1$',
      '$\\mathbf{v}_2 = \\mathbf{x}_2 - \\dfrac{\\mathbf{x}_2 \\cdot \\mathbf{v}_1}{\\mathbf{x}_2 \\cdot \\mathbf{x}_2}\\,\\mathbf{x}_2$',
      '$\\mathbf{v}_2 = \\mathbf{x}_2 - (\\mathbf{x}_2 \\cdot \\mathbf{v}_1)\\,\\mathbf{v}_1$',
      '$\\mathbf{v}_2 = \\dfrac{\\mathbf{x}_2}{\\|\\mathbf{x}_2\\|}$',
    ],
    correctIndex: 0,
    explanation:
      'Við fjarlægjum samsíða þátt $\\mathbf{x}_2$ í stefnu $\\mathbf{v}_1$, sem er hornrétt ofanvarp $\\text{proj}_{\\mathbf{v}_1} \\mathbf{x}_2 = \\frac{\\mathbf{x}_2 \\cdot \\mathbf{v}_1}{\\mathbf{v}_1 \\cdot \\mathbf{v}_1}\\mathbf{v}_1$. Algeng prófagildra er að gleyma nefnaranum $\\mathbf{v}_1 \\cdot \\mathbf{v}_1 = \\|\\mathbf{v}_1\\|^2$ (hann má aðeins sleppa ef $\\mathbf{v}_1$ hefur þegar verið staðlaður í einingarlengd) eða deila með $\\mathbf{x}_2 \\cdot \\mathbf{x}_2$ í stað $\\mathbf{v}_1 \\cdot \\mathbf{v}_1$.',
    theoremRef:
      'Gram-Schmidt reikniritið (Setning 11 í kafla 6.4).',
  },
  {
    id: 'm5_q3',
    type: 'tf',
    question:
      'Satt eða ósatt: Ef jafnan $A\\mathbf{x} = \\mathbf{b}$ er ósamkvæm (engin nákvæm lausn er til), þá hefur eðlilega jöfnuhneppið $A^T A \\hat{\\mathbf{x}} = A^T \\mathbf{b}$ samt alltaf a.m.k. eina lausn $\\hat{\\mathbf{x}}$ sem lágmarkar skekkjuna $\\|\\mathbf{b} - A\\mathbf{x}\\|$.',
    options: ['Satt', 'Ósatt'],
    correctIndex: 0,
    explanation:
      'Satt! Jafnvel þótt $\\mathbf{b}$ liggi utan dálkrúmsins $\\text{Col } A$, þá er hornrétt ofanvarp $\\hat{\\mathbf{b}} = \\text{proj}_{\\text{Col } A}\\,\\mathbf{b}$ alltaf í $\\text{Col } A$. Því er jafnan $A\\hat{\\mathbf{x}} = \\hat{\\mathbf{b}}$ alltaf samkvæm, og hún er jafngild því að $\\mathbf{b} - A\\hat{\\mathbf{x}} \\in (\\text{Col } A)^\\perp = \\text{Nul}(A^T)$, þ.e. $A^T(\\mathbf{b} - A\\hat{\\mathbf{x}}) = \\mathbf{0} \\iff A^T A \\hat{\\mathbf{x}} = A^T \\mathbf{b}$.',
    theoremRef:
      'Setning um lausnir minnstu fervika og eðlilegu jöfnurnar (Setning 13 í kafla 6.5).',
  },
  {
    id: 'm5_q4',
    type: 'mcq',
    question:
      'Hvenær hefur minnstu fervika verkefnið $\\min \\|\\mathbf{b} - A\\mathbf{x}\\|$ EINKVÆMA lausn $\\hat{\\mathbf{x}} = (A^T A)^{-1} A^T \\mathbf{b}$?',
    options: [
      'Þá og því aðeins að dálkar fylkisins $A$ séu línulega óháðir',
      'Þá og því aðeins að $A$ sé ferningsfylki ($m = n$)',
      'Aðeins þegar skekkjan $\\|\\mathbf{b} - A\\hat{\\mathbf{x}}\\|$ er jöfn $0$',
      'Þá og því aðeins að raðir fylkisins $A$ séu hornréttar',
    ],
    correctIndex: 0,
    explanation:
      'Fylkið $A^T A$ er andhverfanlegt þá og því aðeins að dálkar $A$ séu línulega óháðir (því $\\text{Nul}(A^T A) = \\text{Nul}(A)$). Í línulegu aðhvarfi $y = c_0 + c_1 x$ hefur $A$ tvo dálka: $[1, \\dots, 1]^T$ og $[x_1, \\dots, x_n]^T$, sem eru línulega óháðir um leið og a.m.k. tvö $x$-gildi eru ólík!',
    theoremRef:
      'Setning 14 í kafla 6.5: $A^T A$ er andhverfanlegt $\\iff$ dálkar $A$ eru línulega óháðir.',
  },
];
