export type ExamCategory =
  | 'Skilgreiningar & Setningar'
  | 'Eining 1–2'
  | 'Eining 3–4'
  | 'Eining 5–6';

export interface FinalExamQuestion {
  id: string;
  number: number;
  category: ExamCategory;
  sourceTag: string;
  type: 'mcq' | 'tf';
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  theoremRef: string;
}

export const EXAM_CATEGORIES: ExamCategory[] = [
  'Skilgreiningar & Setningar',
  'Eining 1–2',
  'Eining 3–4',
  'Eining 5–6',
];

export const FINAL_EXAM_QUESTIONS: FinalExamQuestion[] = [
  {
    id: 'fe_q1',
    number: 1,
    category: 'Skilgreiningar & Setningar',
    sourceTag: 'Próf 2016/2018',
    type: 'mcq',
    question:
      'Hvaða skilyrði verður vigur $\\mathbf{v} \\in \\mathbb{R}^n$ að uppfylla til að vera **eiginvigur** $n \\times n$ fylkis $A$?',
    options: [
      'Til er tala $\\lambda \\neq 0$ þannig að $A\\mathbf{v} = \\lambda\\mathbf{v}$ (þar sem $\\mathbf{v}$ má vera $\\mathbf{0}$)',
      '$\\mathbf{v} \\neq \\mathbf{0}$ og til er tala $\\lambda$ þannig að $A\\mathbf{v} = \\lambda\\mathbf{v}$',
      '$\\det(A - \\mathbf{v}I) = 0$',
      '$A\\mathbf{v} = \\mathbf{0}$ fyrir sérhvert $\\mathbf{v} \\in \\mathbb{R}^n$',
    ],
    correctIndex: 1,
    explanation:
      'Eiginvigur fylkis $A$ er **ónúllvigur** $\\mathbf{v} \\neq \\mathbf{0}$ þannig að $A\\mathbf{v} = \\lambda\\mathbf{v}$ fyrir einhverja tölu $\\lambda$. Algengasta prófgildran er að gleyma skilyrðinu $\\mathbf{v} \\neq \\mathbf{0}$! Athugaðu hins vegar að eigingildið $\\lambda$ *má* vel vera $0$ (þá er $A\\mathbf{v} = \\mathbf{0}$ með $\\mathbf{v} \\neq \\mathbf{0}$).',
    theoremRef: 'Skilgreining eiginvigurs og eigingildis (Fyrirlestur 16 / Kafli 5.1).',
  },
  {
    id: 'fe_q2',
    number: 2,
    category: 'Skilgreiningar & Setningar',
    sourceTag: 'Próf 2016/2018',
    type: 'mcq',
    question:
      'Hver er nákvæmur munur á **þverstæðum** (orthogonal) og **þverstöðluðum** (orthonormal) grunni $\\{\\mathbf{u}_1, \\dots, \\mathbf{u}_p\\}$?',
    options: [
      'Þverstæður grunnur krefst $\\|\\mathbf{u}_i\\| = 1$, en þverstaðlaður krefst aðeins línulegs óhæðis',
      'Enginn munur — hugtökin tvö merkja nákvæmlega það sama í $\\mathbb{R}^n$',
      'Þverstæður: $\\mathbf{u}_i \\cdot \\mathbf{u}_j = 0$ ef $i \\neq j$; þverstaðlaður bætir við einingarlengd $\\|\\mathbf{u}_i\\| = 1$ fyrir öll $i$',
      'Þverstaðlaður grunnur inniheldur alltaf staðalgrunnvigrana $\\mathbf{e}_1, \\dots, \\mathbf{e}_n$',
    ],
    correctIndex: 2,
    explanation:
      'Í **þverstæðum** grunni standa allir grunnvigrarnir hornrétt hver á annan ($\\mathbf{u}_i \\cdot \\mathbf{u}_j = 0$ þegar $i \\neq j$), en lengdir þeirra mega vera hvaða jákvæðar tölur sem er. **Þverstaðlaður** grunnur er þverstæður grunnur þar sem búið er að staðla alla vigrana í einingarlengd ($\\|\\mathbf{u}_i\\| = 1$, þ.e. $\\mathbf{u}_i \\cdot \\mathbf{u}_j = \\delta_{ij}$).',
    theoremRef: 'Skilgreiningar á þverstæðum og þverstöðluðum mengjum (Kafli 6.2).',
  },
  {
    id: 'fe_q3',
    number: 3,
    category: 'Skilgreiningar & Setningar',
    sourceTag: 'Próf 2017',
    type: 'mcq',
    question:
      'Hver er skilgreiningin á **hornréttu fyllirúmi** $U^\\perp$ hlutrúms $U \\subseteq V$?',
    options: [
      '$U^\\perp = \\{\\mathbf{v} \\in V \\mid \\mathbf{v} \\notin U\\} \\cup \\{\\mathbf{0}\\}$',
      '$U^\\perp = \\{\\mathbf{v} \\in V \\mid \\mathbf{v} \\cdot \\mathbf{u} = 0 \\text{ fyrir eitthvert eitt } \\mathbf{u} \\in U\\}$',
      '$U^\\perp = \\{\\mathbf{v} \\in V \\mid \\mathbf{v} \\cdot \\mathbf{u} = 0 \\text{ fyrir öll } \\mathbf{u} \\in U\\}$',
      '$U^\\perp = \\{\\mathbf{v} \\in U \\mid \\|\\mathbf{v}\\| = 1\\}$',
    ],
    correctIndex: 2,
    explanation:
      'Hornrétta fyllirúmið $U^\\perp$ samanstendur af öllum vigrum $\\mathbf{v} \\in V$ sem standa hornrétt á **SÉRHVERN** vigur $\\mathbf{u}$ í hlutrúminu $U$: $U^\\perp = \\{\\mathbf{v} \\in V \\mid \\mathbf{v} \\cdot \\mathbf{u} = 0 \\text{ fyrir öll } \\mathbf{u} \\in U\\}$. $U^\\perp$ er ávallt hlutrúm í $V$ og $\\dim U + \\dim U^\\perp = \\dim V$.',
    theoremRef: 'Skilgreining á hornréttu fyllirúmi $U^\\perp$ (Kafli 6.1).',
  },
  {
    id: 'fe_q4',
    number: 4,
    category: 'Skilgreiningar & Setningar',
    sourceTag: 'Próf 2013',
    type: 'mcq',
    question:
      'Hvað merkja hugtökin **metorð** ($\\text{rank } A$, einnig nefnt myndvídd) og **núllvídd** ($\\text{nullity } A$) fylkis $A$?',
    options: [
      '$\\text{rank } A$ er fjöldi lína í $A$, en $\\text{nullity } A$ er fjöldi núlla í fylkinu $A$',
      '$\\text{rank } A = \\dim(\\text{Col } A)$ (= fjöldi vendidálka) og $\\text{nullity } A = \\dim(\\text{Nul } A)$ (= fjöldi frjálsra breyta)',
      '$\\text{rank } A = \\dim(\\text{Nul } A)$ og $\\text{nullity } A = \\dim(\\text{Col } A)$',
      '$\\text{rank } A = \\det(A)$ þegar $A$ er ferningsfylki',
    ],
    correctIndex: 1,
    explanation:
      'Metorð fylkis er vídd dálkrúmsins $\\text{rank } A = \\dim(\\text{Col } A)$, sem jafngildir fjölda vendidálka (vendistaka) í stallagerð $A$. Núllvídd fylkis er vídd kjarnarúmsins $\\text{nullity } A = \\dim(\\text{Nul } A)$, sem jafngildir fjölda frjálsra breyta (dálka án vendistaks).',
    theoremRef: 'Skilgreining á rank og nullity & Setning 14.5 (Kafli 4.6).',
  },
  {
    id: 'fe_q5',
    number: 5,
    category: 'Eining 1–2',
    sourceTag: 'Setning 2.2',
    type: 'mcq',
    question:
      'Hvenær er línulegt jöfnuhneppi $A\\mathbf{x} = \\mathbf{b}$ **ósamkvæmt** (hefur enga lausn) út frá efri stallagerð aukna fylkisins $[A \\mid \\mathbf{b}]$?',
    options: [
      'Þegar kerfið hefur a.m.k. eina frjálsa breytu',
      'Þegar neðsta línan í $[A \\mid \\mathbf{b}]$ er öll núll: $[0 \\; \\dots \\; 0 \\mid 0]$',
      'Þá og því aðeins að dálkurinn lengst til hægri sé vendidálkur, þ.e. lína af gerð $[0 \\; \\dots \\; 0 \\mid b]$ með $b \\neq 0$',
      'Þegar fjöldi jafna er minni en fjöldi óþekktra stærða',
    ],
    correctIndex: 2,
    explanation:
      'Samkvæmt Setningu 2.2 (Tilvist og ótvíræðni lausna) er jöfnuhneppi ósamkvæmt þá og því aðeins að efri stallagerð aukna fylkisins $[A \\mid \\mathbf{b}]$ hafi vendistak í **síðasta dálkinum** — sem þýðir jöfnuna $0x_1 + \\dots + 0x_n = b$ með $b \\neq 0$ (mótsögn!). Núlllína $[0\\dots 0 \\mid 0]$ veldur hins vegar engri mótsögn.',
    theoremRef: 'Setning 2.2: Tilvist og ótvíræðni lausna (Kafli 1.2).',
  },
  {
    id: 'fe_q6',
    number: 6,
    category: 'Eining 1–2',
    sourceTag: 'Fyrirlestur 6',
    type: 'tf',
    question:
      'Satt eða ósatt: „Ef $A$ og $B$ eru $n \\times n$ fylki gildir ávallt að $(A + B)(A - B) = A^2 - B^2$.“',
    options: ['Satt', 'Ósatt'],
    correctIndex: 1,
    explanation:
      'Ósatt! Þegar margfaldað er upp úr svigunum fæst $(A + B)(A - B) = A^2 - AB + BA - B^2$. Þar sem fylkjamargföldun er **ekki víxlin** (almennt er $AB \\neq BA$) styttast milliliðirnir $-AB + BA$ EKKI út nema $A$ og $B$ víxlist ($AB = BA$).',
    theoremRef: 'Reiknireglur fylkjamargföldunar — ekki víxlin (Fyrirlestur 6 / Kafli 2.1).',
  },
  {
    id: 'fe_q7',
    number: 7,
    category: 'Eining 1–2',
    sourceTag: 'Setning 10.2',
    type: 'mcq',
    question:
      'Ef $A$ er andhverfanlegt $n \\times n$ fylki en $B$ er **óandhverfanlegt** $n \\times n$ fylki, hvað er hægt að segja um margfeldið $AB$?',
    options: [
      '$AB$ er andhverfanlegt vegna þess að $A^{-1}$ er til',
      '$AB$ er ávallt óandhverfanlegt',
      'Það fer eftir því hvort $\\det(A) > 1$ eða $\\det(A) < 1$',
      '$AB$ er alltaf núllfylkið $0$',
    ],
    correctIndex: 1,
    explanation:
      'Margfeldið $AB$ er **ávallt óandhverfanlegt**! Fljótlegasta sönnunin er með ákveðum: $\\det(AB) = \\det(A) \\cdot \\det(B) = \\det(A) \\cdot 0 = 0$, svo $AB$ getur ekki verið andhverfanlegt. (Einnig: ef $AB$ ætti andhverfu $C$ væri $B(CA) = I$ í mótsögn við að $B$ er óandhverfanlegt.)',
    theoremRef: 'Setning 10.2 & margföldunarregla ákveða $\\det(AB) = \\det A \\det B$ (Kafli 2.2 & 3.2).',
  },
  {
    id: 'fe_q8',
    number: 8,
    category: 'Eining 1–2',
    sourceTag: 'LU-þáttun',
    type: 'mcq',
    question:
      'Ef $A = LU$ þáttun hefur verið fundin, í hvaða röð leysum við jöfnuhneppið $A\\mathbf{x} = \\mathbf{b}$?',
    options: [
      'Fyrst $U\\mathbf{y} = \\mathbf{b}$ fyrir $\\mathbf{y}$, síðan $L\\mathbf{x} = \\mathbf{y}$ fyrir $\\mathbf{x}$',
      'Fyrst $L\\mathbf{y} = \\mathbf{b}$ fyrir $\\mathbf{y}$ (forinnsetning), síðan $U\\mathbf{x} = \\mathbf{y}$ fyrir $\\mathbf{x}$ (endurinnsetning)',
      'Við leysum $L\\mathbf{x} = \\mathbf{b}$ og $U\\mathbf{x} = \\mathbf{b}$ hvort í sínu lagi og leggjum lausnirnar saman',
      'Fyrst $L^T \\mathbf{y} = \\mathbf{b}$, síðan $U^{-1}\\mathbf{y} = \\mathbf{x}$',
    ],
    correctIndex: 1,
    explanation:
      'Við ritum $A\\mathbf{x} = L(U\\mathbf{x}) = \\mathbf{b}$ og skilgreinum hjálparvigurinn $\\mathbf{y} = U\\mathbf{x}$. Þá leysum við **fyrst** neðra þríhyrningshneppið $L\\mathbf{y} = \\mathbf{b}$ ofan frá og niður, og **síðan** efra þríhyrningshneppið $U\\mathbf{x} = \\mathbf{y}$ neðan frá og upp!',
    theoremRef: 'Lausnarferli með $A = LU$ þáttun (Kafli 2.5).',
  },
  {
    id: 'fe_q9',
    number: 9,
    category: 'Eining 3–4',
    sourceTag: 'Ákveðureglur',
    type: 'mcq',
    question:
      'Ef $A$ er $3 \\times 3$ fylki með $\\det A = 4$, hver er þá ákveðan $\\det(2A)$?',
    options: ['$8$', '$12$', '$24$', '$32$'],
    correctIndex: 3,
    explanation:
      'Þegar $3 \\times 3$ fylki $A$ er margfaldað með tölunni $2$ margfaldast **allar þrjár línur** fylkisins með $2$. Hver lína sem margfölduð er með $2$ tvöfaldar ákveðuna, svo $\\det(2A) = 2^3 \\det(A) = 8 \\cdot 4 = 32$. (Klassísk prófgildra er að svara $2 \\cdot 4 = 8$!)',
    theoremRef: 'Skölunarregla ákveðu fyrir $n \\times n$ fylki: $\\det(kA) = k^n \\det(A)$ (Kafli 3.2).',
  },
  {
    id: 'fe_q10',
    number: 10,
    category: 'Eining 3–4',
    sourceTag: 'Ákveðureglur',
    type: 'mcq',
    question:
      'Ef $A$ og $B$ eru $n \\times n$ fylki með $\\det A = 3$ og $\\det B = -2$, hver er þá $\\det(A^{-1} B^T)$?',
    options: ['$-6$', '$-\\dfrac{2}{3}$', '$\\dfrac{2}{3}$', '$-\\dfrac{3}{2}$'],
    correctIndex: 1,
    explanation:
      'Við notum þrjár lykilreglur ákveða: $\\det(XY) = \\det X \\cdot \\det Y$, $\\det(A^{-1}) = \\frac{1}{\\det A}$ og $\\det(B^T) = \\det B$. Þar með fæst $\\det(A^{-1} B^T) = \\det(A^{-1}) \\cdot \\det(B^T) = \\frac{1}{3} \\cdot (-2) = -\\frac{2}{3}$.',
    theoremRef: 'Reiknireglur ákveða fyrir margfeldi, andhverfu og byltingu (Kafli 3.2).',
  },
  {
    id: 'fe_q11',
    number: 11,
    category: 'Eining 3–4',
    sourceTag: 'Setning 14.5',
    type: 'mcq',
    question:
      'Látum $A$ vera $4 \\times 7$ fylki með $\\text{nullity } A = 4$. Hver er $\\text{rank } A$ og er línulega vörpunin $T(\\mathbf{x}) = A\\mathbf{x}$ átæk (onto $\\mathbb{R}^4$)?',
    options: [
      '$\\text{rank } A = 3$, og $T$ er EKKI átæk vegna þess að $3 < 4$',
      '$\\text{rank } A = 3$, og $T$ er átæk',
      '$\\text{rank } A = 0$, svo $T$ er núllvörpunin',
      '$\\text{rank } A = 4$, svo $T$ er átæk á $\\mathbb{R}^4$',
    ],
    correctIndex: 0,
    explanation:
      'Samkvæmt Setningu 14.5 (Rank-nullity) er $\\text{rank } A + \\text{nullity } A = n$ þar sem $n = 7$ er fjöldi dálka. Því er $\\text{rank } A = 7 - 4 = 3$. Til að $T: \\mathbb{R}^7 \\to \\mathbb{R}^4$ sé átæk þarf $\\text{Col } A = \\mathbb{R}^4$, þ.e. $\\text{rank } A = 4$. Þar sem $3 < 4$ er $T$ **ekki átæk**.',
    theoremRef: 'Setning 14.5 (Rank-nullity: $\\text{rank } A + \\text{nullity } A = n$, Kafli 4.6).',
  },
  {
    id: 'fe_q12',
    number: 12,
    category: 'Eining 3–4',
    sourceTag: 'Heimadæmi 10',
    type: 'mcq',
    question:
      'Er einingarhvelið $H = \\{\\mathbf{v} \\in \\mathbb{R}^3 \\mid \\|\\mathbf{v}\\| = 1\\}$ hlutrúm í $\\mathbb{R}^3$?',
    options: [
      'Já, vegna þess að einingarhvelið er samhverft um núllpunktinn',
      'Nei, vegna þess að $\\mathbf{0} \\notin H$ ($\\|\\mathbf{0}\\| = 0 \\neq 1$) auk þess sem $H$ er hvorki lokað undir samlagningu né skölun',
      'Já, það hefur vídd $2$ í $\\mathbb{R}^3$',
      'Aðeins ef við notum staðalinnfeldið',
    ],
    correctIndex: 1,
    explanation:
      'Nei! Fyrsta og fljótlegasta prófið á hlutrúmi er hvort núllvigurinn sé í menginu: hér er $\\|\\mathbf{0}\\| = 0 \\neq 1$, svo $\\mathbf{0} \\notin H$. Það eitt nægir til að hafna því að $H$ sé hlutrúm (að auki er t.d. $2\\mathbf{e}_1 \\notin H$ og $\\mathbf{e}_1 + \\mathbf{e}_2 \\notin H$).',
    theoremRef: 'Skilgreining hlutrúms — skilyrðið $\\mathbf{0} \\in H$ (Kafli 4.1).',
  },
  {
    id: 'fe_q13',
    number: 13,
    category: 'Eining 3–4',
    sourceTag: 'Próf 2016',
    type: 'mcq',
    question:
      'Hver er vídd hlutrúmsins $U = \\{a_0 + a_1 t + a_2 t^2 + a_3 t^3 \\in \\mathbb{P}_3 \\mid a_0 + a_1 = 0\\}$?',
    options: ['$1$', '$2$', '$3$', '$4$'],
    correctIndex: 2,
    explanation:
      'Skilyrðið $a_0 + a_1 = 0$ gefur $a_1 = -a_0$, en $a_0, a_2, a_3$ eru þrjár frjálsar breytur: $p(t) = a_0(1 - t) + a_2 t^2 + a_3 t^3$. Mengið $\\{1 - t,\\; t^2,\\; t^3\\}$ er línulega óháð og spannar $U$, svo $\\dim U = 3$. (Ein óháð jafna lækkar vídd $\\mathbb{P}_3$ úr $4$ niður í $3$.)',
    theoremRef: 'Grunnur og vídd hlutrúms í margliðurúminu $\\mathbb{P}_3$ (Kafli 4.5).',
  },
  {
    id: 'fe_q14',
    number: 14,
    category: 'Eining 3–4',
    sourceTag: 'Fyrirlestur 12 & Vinnustofa 8',
    type: 'mcq',
    question:
      'Skoðum afleiðuvörpunina $D: \\mathbb{P}_3 \\to \\mathbb{P}_3$ sem skilgreind er með $D(p) = p\'$. Er $D$ eintæk? Er hún átæk?',
    options: [
      'Bæði eintæk og átæk',
      'Eintæk en ekki átæk',
      'Átæk en ekki eintæk',
      'Hvorki eintæk né átæk',
    ],
    correctIndex: 3,
    explanation:
      '$D$ er **hvorki eintæk né átæk**: (1) Hún er ekki eintæk því allar fastamargliður deilda í núll, svo $\\ker D = \\text{Span}\\{1\\} \\neq \\{0\\}$. (2) Hún er ekki átæk á $\\mathbb{P}_3$ því afleiða margliðu af stigi $\\le 3$ hefur stig í mesta lagi $2$, svo t.d. $t^3 \\notin \\text{Range}(D)$.',
    theoremRef: 'Kjarni og myndrúm línulegra varpana á vigurrúmum (Fyrirlestur 12 / Kafli 4.2).',
  },
  {
    id: 'fe_q15',
    number: 15,
    category: 'Eining 5–6',
    sourceTag: 'Fyrirlestur 17',
    type: 'mcq',
    question:
      '$6 \\times 6$ fylki $A$ hefur kennimargliðuna $(\\lambda - 2)^3(\\lambda + 1)^2(\\lambda + 7)$. Hvað þarf að gilda um víddir eiginrúmanna svo $A$ sé **hornalínugeranlegt**?',
    options: [
      '$\\dim E_2 = 1$, $\\dim E_{-1} = 1$ og $\\dim E_{-7} = 1$',
      '$\\dim E_2 = 3$ og $\\dim E_{-1} = 2$ (en $\\dim E_{-7} = 1$ gildir sjálfkrafa)',
      'Fylkið getur aldrei verið hornalínugeranlegt vegna þess að eigingildin eru ekki 6 ólíkar tölur',
      '$\\det(A) \\neq 0$',
    ],
    correctIndex: 1,
    explanation:
      'Algebruleg margfeldni eigingildanna $\\lambda = 2, -1, -7$ er $3, 2$ og $1$. Fyrir einfalt eigingildi ($\\lambda = -7$) er rúmfræðileg margfeldni alltaf jöfn $1$. Fylkið er því hornalínugeranlegt þá og því aðeins að $\\dim E_2 = 3$ og $\\dim E_{-1} = 2$ svo heildarsumma vídda eiginrúmanna verði $3 + 2 + 1 = 6$.',
    theoremRef: 'Hornalínugeringarsetningin (Fyrirlestur 17 / Setning 7 í kafla 5.3).',
  },
  {
    id: 'fe_q16',
    number: 16,
    category: 'Eining 5–6',
    sourceTag: 'Setning 16.4',
    type: 'mcq',
    question:
      'Ef $n \\times n$ fylkin $A$ og $B$ eru **ámóta** ($B = PAP^{-1}$), hvað eiga þau ávallt sameiginlegt?',
    options: [
      'Nákvæmlega sömu eiginvigra og sömu stök á hornalínunni',
      'Sömu kennimargliðu, sömu eigingildi (með sömu margfeldni), sömu ákveðu og sama rank — en EKKI endilega sömu eiginvigra',
      'Aðeins sama rank, en eigingildin breytast um þáttinn $\\det P$',
      'Þau eru línujafngild (hafa sama RREF)',
    ],
    correctIndex: 1,
    explanation:
      'Ámóta fylki lýsa sömu línulegu vörpun í ólíkum grunnum. Því varðveitast kennimargliðan $\\det(B - \\lambda I) = \\det(A - \\lambda I)$, öll eigingildi, ákveðan $\\det B = \\det A$, sporið $\\text{tr } B = \\text{tr } A$ og $\\text{rank } B = \\text{rank } A$. Hins vegar breytast eiginvigrarnir almennt ($\\mathbf{v}_B = P^{-1}\\mathbf{v}_A$ ef $B = P^{-1}AP$).',
    theoremRef: 'Setning 16.4: Eiginleikar ámóta fylkja (Kafli 5.2).',
  },
  {
    id: 'fe_q17',
    number: 17,
    category: 'Eining 5–6',
    sourceTag: 'Setning 19.4',
    type: 'mcq',
    question:
      '$3 \\times 3$ fylki $A$ hefur eigingildin $\\lambda_1 = 2$, $\\lambda_2 = -3$ og $\\lambda_3 = 5$. Hver er ákveðan $\\det A$ og er $A$ andhverfanlegt?',
    options: [
      '$\\det A = 4 \\neq 0$, svo $A$ er andhverfanlegt',
      '$\\det A = -30 \\neq 0$, svo $A$ er andhverfanlegt',
      '$\\det A = 30$, en ekki er hægt að segja til um hvort $A$ sé andhverfanlegt',
      '$\\det A = 0$ vegna þess að eitt eigingildið er neikvætt',
    ],
    correctIndex: 1,
    explanation:
      'Ákveða ferningsfylkis er alltaf jöfn **margfeldi** allra eigingilda þess (talinna með algebrulegri margfeldni): $\\det A = \\lambda_1 \\lambda_2 \\lambda_3 = 2 \\cdot (-3) \\cdot 5 = -30$. Þar sem $\\det A \\neq 0$ (þ.e. $0$ er ekki eigingildi) er $A$ andhverfanlegt! (Ath.: summa eigingildanna $2 - 3 + 5 = 4$ gefur sporið $\\text{tr } A$, ekki $\\det A$.)',
    theoremRef: 'Setning 19.4: $\\det A = \\prod_{i=1}^n \\lambda_i$ og Langa setningin.',
  },
  {
    id: 'fe_q18',
    number: 18,
    category: 'Eining 5–6',
    sourceTag: 'Setning 21.4 & Fylgisetning 23.1',
    type: 'mcq',
    question:
      'Ef $U$ er **þverstaðlað** $n \\times n$ fylki (dálkar þess mynda þverstaðlaðan grunn fyrir $\\mathbb{R}^n$), hvað gildir þá um $U^{-1}$ og $\\det U$?',
    options: [
      '$U^{-1} = U$ og $\\det U = 1$',
      '$U^{-1} = U^T$ og $\\det U = \\pm 1$',
      '$U^{-1} = -U^T$ og $\\det U = 0$',
      '$U^{-1} = U^T$ og $\\det U = n$',
    ],
    correctIndex: 1,
    explanation:
      'Fyrir þverstaðlað ferningsfylki gildir $U^T U = I_n$, sem þýðir beint að $U^{-1} = U^T$! Þegar tekin er ákveða fæst $1 = \\det(I_n) = \\det(U^T U) = \\det(U^T)\\det(U) = (\\det U)^2$, sem gefur $\\det U = \\pm 1$.',
    theoremRef: 'Setning 21.4 & Fylgisetning 23.1: Eiginleikar þverstaðlaðra fylkja (Kafli 6.2).',
  },
  {
    id: 'fe_q19',
    number: 19,
    category: 'Eining 5–6',
    sourceTag: 'Setning 23.4 & 23.5',
    type: 'mcq',
    question:
      'Hvaða ferningsfylki $A$ yfir rauntölurnar $\\mathbb{R}$ eru **þverhornalínugeranleg** ($A = PDP^T$ þar sem $P^T P = I$)?',
    options: [
      'Öll andhverfanleg $n \\times n$ fylki',
      'Öll þríhyrningsfylki með ólík stök á hornalínunni',
      'Nákvæmlega samhverf fylki ($A^T = A$); eigingildi þeirra eru öll rauntölur og eiginrúm ólíkra eigingilda eru hornrétt',
      'Aðeins fylki sem hafa jákvæð eigingildi ($\\lambda_i > 0$)',
    ],
    correctIndex: 2,
    explanation:
      'Samkvæmt Rófsetningunni (Setningar 23.4 og 23.5) er raungilt $n \\times n$ fylki $A$ þverhornalínugeranlegt ($A = PDP^T$) **þá og því aðeins að $A$ sé samhverft ($A^T = A$)**. Fyrir samhverf fylki eru öll eigingildi rauntölur, vídd hvers eiginrúms jafngildir algebrulegri margfeldni og eiginrúm ólíkra eigingilda eru hornrétt.',
    theoremRef: 'Setning 23.4 & 23.5: Rófsetningin fyrir samhverf fylki (Kafli 7.1).',
  },
  {
    id: 'fe_q20',
    number: 20,
    category: 'Eining 5–6',
    sourceTag: 'Kafli 6.5',
    type: 'mcq',
    question:
      'Hver er **normaljafnan** til að finna lausn minnstu fervika $\\hat{\\mathbf{x}}$ á $A\\mathbf{x} = \\mathbf{b}$, og hvaða rúmfræðilega skilyrði uppfyllir villuvigurinn $\\mathbf{b} - A\\hat{\\mathbf{x}}$?',
    options: [
      '$A A^T \\hat{\\mathbf{x}} = \\mathbf{b}$, og $\\mathbf{b} - A\\hat{\\mathbf{x}} \\in \\text{Col } A$',
      '$A^T A \\hat{\\mathbf{x}} = A^T \\mathbf{b}$, og $\\mathbf{b} - A\\hat{\\mathbf{x}} \\in (\\text{Col } A)^\\perp$',
      '$A^T \\hat{\\mathbf{x}} = \\mathbf{b}$, og $\\mathbf{b} - A\\hat{\\mathbf{x}} = \\mathbf{0}$ alltaf',
      '$A^2 \\hat{\\mathbf{x}} = A\\mathbf{b}$, og $\\mathbf{b} - A\\hat{\\mathbf{x}} \\perp \\mathbf{b}$',
    ],
    correctIndex: 1,
    explanation:
      'Besta nálgunin á $\\mathbf{b}$ í dálkrúminu $\\text{Col } A$ er hornrétta ofanvarpið $\\hat{\\mathbf{b}} = A\\hat{\\mathbf{x}}$. Skekkjuvigurinn $\\mathbf{b} - A\\hat{\\mathbf{x}}$ stendur hornrétt á allt dálkrúmið, þ.e. $\\mathbf{b} - A\\hat{\\mathbf{x}} \\in (\\text{Col } A)^\\perp = \\text{Nul}(A^T)$, sem gefur $A^T(\\mathbf{b} - A\\hat{\\mathbf{x}}) = \\mathbf{0} \\iff A^T A \\hat{\\mathbf{x}} = A^T \\mathbf{b}$.',
    theoremRef: 'Setning um lausnir minnstu fervika og normaljöfnur (Kafli 6.5).',
  },
];
