# SPEC.md — STÆ107G Línuleg algebra: Gagnvirkur myndrænn kennslu- og prófavefur

## 1. Markmið og kennslufræði
Þessi vefsíða er gagnvirkt stuðningstól fyrir lokapróf í **STÆ107G Línuleg algebra** (Háskóli Íslands). Allt viðmót, skýringar, ör-áskoranir og skilningspróf eru á **íslensku** með réttum íslenskum stærðfræðihugtökum.

Síðan er **ekki** reiknivél til að leysa heimadæmi, heldur myndrænn skilningsvettvangur sem byggir upp innsæi skref fyrir skref með **4 þrepa kennslulykkju** í hverjum módúl:
1. **Kjarnahugmyndin (30 sek):** Hnitmiðuð útskýring á mannmáli + lykilformúla í LaTeX (KaTeX).
2. **Gagnvirkur hermir + Ör-áskoranir:** 2D eða 3D hermir með sliderum/forstillingum og 2–3 litlum markmiðum (*„tékklisti“*) sem verða græn sjálfkrafa þegar notandi nær stærðfræðilega skilyrðinu.
3. **Brú yfir á lokaprófið:** Samanbrjótanlegur rammi sem sýnir hvaða setningu á að vísa í á prófi og hvernig á að **sannreyna lausnina** handvirkt ($Ax = b$, $AA^{-1} = I$, $Av = \lambda v$, $\mathbf{u}_i \cdot \mathbf{u}_j = 0$).
4. **Skilningspróf (3–5 spurningar):** Fjölval og Satt/Ósatt með ítarlegri íslenskri útskýringu og vísun í setningu við hvert svar.

---

## 2. Tæknistakkur og hönnun
* **Grunnur:** Vite + React + TypeScript + Tailwind CSS.
* **3D grafík:** `three`, `@react-three/fiber`, `@react-three/drei` (`OrbitControls`, `Html`, `Line`, `Grid`).
* **2D grafík:** Hreinn HTML5 `<canvas>` með `devicePixelRatio` stuðningi fyrir skörp hnitakerfi, vigurörvar og afmyndanir.
* **Stærðfræðiformúlur:** `katex` (með `katex/dist/katex.min.css`) í gegnum endurnýtanlegan `<MathTex />` íhlut.
* **Gagnageymsla:** Enginn bakendi. Öll framvinda (kláraðar ör-áskoranir, einkunnir úr skilningsprófum, valið þema) vistast í `localStorage`.
* **Útlit:** Hreint, nútímalegt, dökk/ljós þemastilling (sjálfgefið dökkur „studio“ bakgrunnur svo litir vigra og 3D sléttna skeri sig vel út). Skýr vinstri hliðarstika (sidebar) með framvinduvísi og merkingu á **„Forgangur: Nýjasta efnið“** (Módúlar 4 og 5).

---

## 3. Möppuskipulag
```text
src/
├── math/
│   └── linalg.ts             # Hrein TS föll: 2x2/3x3 margföldun, det, eigingildi, Gram-Schmidt, ofanvarp, minnstu fervik
├── components/
│   ├── MathTex.tsx           # KaTeX wrapper (inline & block)
│   ├── Plane2D.tsx           # Endurnýtanlegur 2D Canvas (hnitagrind, vigrar, afmyndun, J-stafur)
│   ├── Scene3D.tsx           # Endurnýtanlegt 3D svið (OrbitControls, ásar, 3D örvar, sléttur, 90° hornamerki)
│   ├── ModuleShell.tsx       # 4-þrepa kennsluflæðið, ör-áskoranir, prófbrú og quiz-hluti
│   └── Sidebar.tsx           # Leiðsögn, heildarframvinda og forgangsmerki
├── modules/
│   ├── Module1Span.tsx       # Módúll 1: Spann, samantektir & línulegt óhæði (3D)
│   ├── Module2Transform.tsx  # Módúll 2: Línulegar varpanir, ákveður & kjarnarúm (2D + 3D)
│   ├── Module3Subspace.tsx   # Módúll 3: Hlutrúm, grunnar & B-hnit (2D + 3D)
│   ├── Module4Eigen.tsx      # Módúll 4: Eigingildi, hornalínugering & Rófsetningin (2D + 3D) [FORGANGUR]
│   ├── Module5Ortho.tsx      # Módúll 5: Innfeldi, 3D ofanvarp, Gram-Schmidt & Minnstu fervik (3D + 2D) [FORGANGUR]
│   └── Module6ExamBank.tsx   # Módúll 6: Lokaprófsmynstur, setninganet & sannreyning
├── data/
│   └── quizzes.ts            # Allar íslensku spurningarnar + rökstuðningur
├── hooks/
│   └── useProgress.ts        # localStorage framvindukrókur
└── App.tsx
```

---

## 4. Nákvæm lýsing á módúlum

### Módúll 4 (Forgangur — Sprettur 1): Eigingildi, hornalínugering & Rófsetningin
* **2D Eiginvigur-leitari:**
  * Sliders fyrir $2 \times 2$ fylki $A = \begin{bmatrix} a & b \\ c & d \end{bmatrix}$ auk forstillinga:
    1. *Tvö rauneigingildi:* $\begin{bmatrix} 3 & 1 \\ 0 & 2 \end{bmatrix}$
    2. *Speglun um $y=x$:* $\begin{bmatrix} 0 & 1 \\ 1 & 0 \end{bmatrix}$
    3. *Skekking (ekki hornalínugeranlegt):* $\begin{bmatrix} 1 & 2 \\ 0 & 1 \end{bmatrix}$
    4. *Snúningur (tvinneigingildi):* $\begin{bmatrix} 0 & -1 \\ 1 & 0 \end{bmatrix}$
  * Horn-slider $\theta \in [0^\circ, 360^\circ]$ snýr einingarvigri $\mathbf{x}$ og teiknar samtímis $A\mathbf{x}$.
  * Þegar $\mathbf{x}$ og $A\mathbf{x}$ eru samsíða (innan vikmarka) lýsist eiginlínan upp, birtir $\lambda$ og merkir stefnuna.
  * Sýnir rauntíma útreikning á kennimargliðu $\det(A - \lambda I) = 0$, eigingildum og hvort $A = PDP^{-1}$ sé mögulegt.
* **3D Rófsetningin (flipi innan Módúls 4):**
  * Sýnir samhverfa $3 \times 3$ fylkið $A = \begin{bmatrix} 1 & -2 & 2 \\ -2 & 1 & 2 \\ 2 & 2 & 1 \end{bmatrix}$ (beint úr fyrirlestri 23) með eigingildin $\lambda_1 = 3$ (tvöfalt, 2D eiginslétta) og $\lambda_2 = -3$ (einfalt, 1D eiginlína).
  * Notandi snýr 3D rúminu og sér að eiginsléttan og eiginlínan standa nákvæmlega $90^\circ$ hornrétt hvort á annað. Hnappur sýnir þverstaðlaða grunninn úr Gram-Schmidt.
* **Ör-áskoranir:**
  1. Finndu eiginstefnu með því að snúa $\mathbf{x}$ þannig að $A\mathbf{x}$ lendi á sömu línu.
  2. Veldu skekkingarfylkið og staðfestu af hverju það er ekki hornalínugeranlegt (aðeins 1 eiginstefna).
  3. Veldu snúningsfylkið og athugaðu hvers vegna engin raun-eiginstefna finnst.

### Módúll 5 (Forgangur — Sprettur 1): Innfeldi, 3D ofanvarp, Gram-Schmidt & Minnstu fervik
* **Flipi A — 3D Hornrétt ofanvarp á sléttu $W = \text{Col } A$:**
  * Sléttan $W = \text{Span}\{\mathbf{u}_1, \mathbf{u}_2\}$ í $\mathbb{R}^3$ (t.d. úr fyrirlestri 22).
  * Sliders fyrir markvigur $\mathbf{b} = (b_1, b_2, b_3)$.
  * Teiknar $\mathbf{b}$ (rautt), ofanvarpið $\hat{\mathbf{b}} \in W$ (blátt), og þverþáttinn/villuvigurinn $\mathbf{z} = \mathbf{b} - \hat{\mathbf{b}} \in W^\perp$ (fjólublátt) með $90^\circ$ hornamerki. Sýnir skekkjuna $\|\mathbf{b} - \hat{\mathbf{b}}\|$ og innfeldið $\mathbf{z} \cdot \hat{\mathbf{b}} = 0$ í rauntíma.
* **Flipi B — Gram-Schmidt skref-fyrir-skref (3D):**
  * Byrjar með tvo eða þrjá skakka grunnvigra $\mathbf{x}_1, \mathbf{x}_2, \mathbf{x}_3$.
  * Hnappar: *Upphafsgrunnur* $\to$ *Skref 1 ($\mathbf{v}_1 = \mathbf{x}_1$)* $\to$ *Skref 2 (draga frá ofanvarp á $\mathbf{v}_1$)* $\to$ *Skref 3 (þverstæða $\mathbf{v}_3$)* $\to$ *Staðla (lengd 1)*.
* **Flipi C — Minnstu fervik á plani (2D):**
  * Gagnvirkir punktar á 2D hnitakerfi sem notandi getur dregið með músinni.
  * Reiknar bestu línu $y = c_0 + c_1 x$ með eðlilegu jöfnunum $A^T A \hat{\mathbf{x}} = A^T \mathbf{b}$, sýnir lóðréttu skekkjurnar og heildarfervikasummuna $\|\mathbf{b} - A\hat{\mathbf{x}}\|^2$.
* **Ör-áskoranir:**
  1. Færðu $\mathbf{b}$ niður í sléttuna $W$ þannig að skekkjan $\|\mathbf{b} - \hat{\mathbf{b}}\| < 0.05$.
  2. Keyrðu Gram-Schmidt alla leið í þverstaðlaðan grunn.
  3. Raðaðu 4 punktum í minnstu fervikum á beina línu þannig að skekkjan verði $0$.

### Módúll 1 (Sprettur 2): Spann, samantektir & línulegt óhæði (3D)
* 3D svið með vigrunum $\mathbf{v}_1, \mathbf{v}_2, \mathbf{v}_3$ og stuðlum $c_1, c_2, c_3$.
* Sýnir hvort $\text{Span}\{\mathbf{v}_1, \mathbf{v}_2, \mathbf{v}_3\}$ sé lína (vídd 1), slétta (vídd 2) eða allt $\mathbb{R}^3$ (vídd 3).
* Sýnir markvigur $\mathbf{b}$ og merkir hvort $Ax = b$ sé samkvæmt eða ósamkvæmt.

### Módúll 2 (Sprettur 2): Línulegar varpanir, ákveður & kjarnarúm (2D + 3D)
* **2D:** Sliders fyrir $2 \times 2$ fylki $A$, hnitagrind, einingarferningur og pixlaði stafurinn **J** (úr Vinnustofu 4) afmyndast mjúklega. Sýnir $\det A$, $\text{rank } A$, $\text{nullity } A$, $\text{Col } A$ og $\text{Nul } A$ (þegar $\det A = 0$).
* **3D flipi:** Einingarteningur afmyndast í samhliðung með rúmmál $|\det A|$.

### Módúll 3 (Sprettur 2): Hlutrúm, grunnar & $\mathcal{B}$-hnit (2D + 3D)
* **Hlutrúmaprófari:** Velur mengi ($y = 2x$, $y = 2x + 1$, $x^2 - y^2 = 0$), prófar $\mathbf{0} \in H$, $\mathbf{u} + \mathbf{v} \in H$ og $c\mathbf{u} \in H$ sjónrænt.
* **$\mathcal{B}$-hnit:** Skekkt hnitakerfi grunnsins $\mathcal{B} = \{\mathbf{b}_1, \mathbf{b}_2\}$ leggst ofan á venjulega kerfið; sýnir $P_{\mathcal{B}}[\mathbf{x}]_{\mathcal{B}} = \mathbf{x}$.

### Módúll 6 (Sprettur 3): Lokaprófsmynstur, setninganet & sannreyning
* Gagnvirkt tengslanet yfir *Setninguna um einkenni andhverfanlegra fylkja*.
* Skilnings- og rökstuðningspróf yfir Gauss-eyðingu, vendistök, LU-þáttun ($A = LU$), reglu Cramers og sannreyningu lausna.

---

## 5. Sprettaskipting
* **Sprettur 1:** Uppsetning verkefnis + `linalg.ts` + `MathTex` + `Plane2D` + `Scene3D` + `ModuleShell` + **Módúll 4** + **Módúll 5**.
* **Sprettur 2:** **Módúll 1**, **Módúll 2** og **Módúll 3**.
* **Sprettur 3:** **Módúll 6** (Lokaprófs- og setningabanki) + lokafínpússun.