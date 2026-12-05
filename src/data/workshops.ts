export type WorkshopId = 'ws9' | 'ws10' | 'ws11' | 'ws12';

export function isWorkshopId(id: string): id is WorkshopId {
  return id === 'ws9' || id === 'ws10' || id === 'ws11' || id === 'ws12';
}

export type WorkshopVisualId =
  | 'ws9_p1'
  | 'ws9_p2'
  | 'ws9_p3'
  | 'ws9_p4'
  | 'ws9_p5'
  | 'ws9_p6'
  | 'ws10_p1'
  | 'ws10_p2'
  | 'ws10_p3'
  | 'ws10_p4'
  | 'ws10_p5'
  | 'ws10_p6'
  | 'ws10_p7'
  | 'ws10_p8'
  | 'ws11_p1'
  | 'ws11_p2'
  | 'ws11_p3'
  | 'ws11_p4'
  | 'ws11_p5'
  | 'ws11_p6'
  | 'ws12_p1'
  | 'ws12_p2'
  | 'ws12_p3'
  | 'ws12_p4'
  | 'ws12_p5'
  | 'ws12_p6'
  | 'ws12_p7';

export interface WorkshopHintTriple {
  /** Vísbending 1 · Hugmynd (conceptual nudge — no numbers plugged in) */
  idea: string;
  /** Vísbending 2 · Uppsetning (exact equation / matrix setup to compute by hand) */
  setup: string;
  /** Vísbending 3 · Millitékk (intermediate checkpoint value to spot slips) */
  checkpoint: string;
}

export interface SelfCheckResult {
  ok: boolean;
  feedback: string;
}

export type SelfCheckSpec =
  | {
      kind: 'choice';
      prompt: string;
      options: string[];
      correctIndex: number;
      successMsg: string;
      errorFeedback: string;
    }
  | {
      kind: 'text';
      prompt: string;
      placeholder: string;
      validate: (raw: string) => SelfCheckResult;
    };

export interface WorkshopSubPart {
  id: string;
  label: string;
  question: string;
  selfCheck: SelfCheckSpec;
  hints: WorkshopHintTriple;
  solutionSteps: string[];
  solutionTex?: string;
  verificationTex: string;
}

export interface WorkshopProblem {
  id: string;
  number: number;
  pillLabel: string;
  title: string;
  sourceTag: string;
  statement: string;
  statementTex?: string[];
  isBonus?: boolean;
  visualId: WorkshopVisualId;
  visualTitle: string;
  visualCaption: string;
  subParts: WorkshopSubPart[];
}

export interface WorkshopSpec {
  id: WorkshopId;
  number: number;
  title: string;
  shortTitle: string;
  subtitle: string;
  description: string;
  problems: WorkshopProblem[];
}

export function isWorkshopProblemSolved(
  problem: WorkshopProblem,
  completedSubparts: Record<string, boolean>
): boolean {
  return (
    problem.subParts.length > 0 &&
    problem.subParts.every((sp) => Boolean(completedSubparts[sp.id]))
  );
}

export function countSolvedCoreProblems(
  workshop: WorkshopSpec,
  completedSubparts: Record<string, boolean>
): { done: number; total: number } {
  const core = workshop.problems.filter((p) => !p.isBonus);
  const done = core.filter((p) =>
    isWorkshopProblemSolved(p, completedSubparts)
  ).length;
  return { done, total: core.length };
}

export function getAllWorkshopSubpartIds(workshop: WorkshopSpec): string[] {
  return workshop.problems.flatMap((p) => p.subParts.map((sp) => sp.id));
}

// ==========================================
// Pure, Forgiving Math Input Parsers (no eval)
// ==========================================

function parseSimpleTerm(term: string): number | null {
  let s = term.trim();
  if (!s) return null;

  let sign = 1;
  while (s.startsWith('+') || s.startsWith('-')) {
    if (s[0] === '-') sign *= -1;
    s = s.slice(1).trim();
  }
  if (!s) return null;

  // Match optional coefficient * sqrt(n) / optional denom
  // e.g., sqrt(5), 2*sqrt(3), 2sqrt(3), sqrt(5)/2, 2*sqrt(3)/5
  const sqrtMatch =
    /^(?:(\d+(?:\.\d+)?)\s*\*?\s*)?sqrt\(\s*(\d+(?:\.\d+)?)\s*\)(?:\s*\/\s*(\d+(?:\.\d+)?))?$/i.exec(
      s
    );
  if (sqrtMatch) {
    const coef = sqrtMatch[1] ? Number(sqrtMatch[1]) : 1;
    const rad = Number(sqrtMatch[2]);
    const denom = sqrtMatch[3] ? Number(sqrtMatch[3]) : 1;
    if (!Number.isFinite(coef) || !Number.isFinite(rad) || rad < 0 || denom === 0) {
      return null;
    }
    return sign * ((coef * Math.sqrt(rad)) / denom);
  }

  // Match shorthand like sqrt5 or 2sqrt3
  const sqrtShort =
    /^(?:(\d+(?:\.\d+)?)\s*\*?\s*)?sqrt\s*(\d+(?:\.\d+)?)(?:\s*\/\s*(\d+(?:\.\d+)?))?$/i.exec(
      s
    );
  if (sqrtShort) {
    const coef = sqrtShort[1] ? Number(sqrtShort[1]) : 1;
    const rad = Number(sqrtShort[2]);
    const denom = sqrtShort[3] ? Number(sqrtShort[3]) : 1;
    if (!Number.isFinite(coef) || !Number.isFinite(rad) || rad < 0 || denom === 0) {
      return null;
    }
    return sign * ((coef * Math.sqrt(rad)) / denom);
  }

  // Match fraction a/b (supporting integers, decimals, and sqrt terms in numerator/denominator)
  const fracMatch = /^([^/]+)\/([^/]+)$/.exec(s);
  if (fracMatch) {
    const num = parseSimpleTerm(fracMatch[1]);
    const den = parseSimpleTerm(fracMatch[2]);
    if (num === null || den === null || den === 0) return null;
    const val = sign * (num / den);
    return Number.isFinite(val) ? val : null;
  }

  // Match plain number
  if (/^\d+(?:\.\d+)?$/.test(s)) {
    const val = Number(s);
    return Number.isFinite(val) ? sign * val : null;
  }

  return null;
}

/**
 * Parses a single real scalar expression like "-1.5", "80/3", "sqrt(5)", "1+2*sqrt(3)", "1 - 2√3".
 */
export function parseMathScalar(rawToken: string): number | null {
  let s = rawToken
    .trim()
    .replace(/−/g, '-')
    .replace(/√\s*\(/g, 'sqrt(')
    .replace(/√\s*(\d+(?:\.\d+)?)/g, 'sqrt($1)')
    .replace(/,/g, '.');

  if (!s) return null;

  // Check if the entire string is wrapped in parentheses like "(1 + 2*sqrt(3)) / 2"
  const divParen = /^\(([^()]+)\)\s*\/\s*([+-]?\d+(?:\.\d+)?)$/.exec(s);
  if (divParen) {
    const inner = parseMathScalar(divParen[1]);
    const denom = Number(divParen[2]);
    if (inner === null || !Number.isFinite(denom) || denom === 0) return null;
    return inner / denom;
  }

  // Split into additive terms on top-level + or - (not inside parentheses)
  const terms: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === '(') depth++;
    else if (ch === ')') depth = Math.max(0, depth - 1);
    else if (depth === 0 && i > start && (ch === '+' || ch === '-')) {
      const prev = s.slice(start, i).trim();
      if (prev.length > 0 && !prev.endsWith('/') && !prev.endsWith('*')) {
        terms.push(prev);
        start = i;
      }
    }
  }
  terms.push(s.slice(start).trim());

  let total = 0;
  for (const t of terms) {
    const val = parseSimpleTerm(t);
    if (val === null) return null;
    total += val;
  }
  return Number.isFinite(total) ? total : null;
}

/**
 * Parses a list of 1+ scalars from user input such as "(608, 607)", "80/3, 40/3", "0,7 og 1", "1; -1; 1; -1".
 */
function unwrapOuterBrackets(s: string): string {
  let cur = s.trim();
  const pairs: Record<string, string> = { '(': ')', '[': ']', '{': '}' };
  while (cur.length >= 2 && pairs[cur[0]] === cur[cur.length - 1]) {
    const open = cur[0];
    const close = pairs[open];
    let depth = 0;
    let wrapsWhole = true;
    for (let i = 0; i < cur.length; i++) {
      if (cur[i] === open) depth++;
      else if (cur[i] === close) depth--;
      if (depth === 0 && i < cur.length - 1) {
        wrapsWhole = false;
        break;
      }
    }
    if (!wrapsWhole || depth !== 0) break;
    cur = cur.slice(1, -1).trim();
  }
  return cur;
}

export function parseScalarList(raw: string): number[] | null {
  const cleaned = unwrapOuterBrackets(raw.trim().replace(/−/g, '-'));

  if (!cleaned) return null;

  let pieces: string[];
  if (cleaned.includes(';') || /\bog\b/i.test(cleaned)) {
    pieces = cleaned
      .split(/;|\bog\b/i)
      .map((p) => p.trim().replace(/,/g, '.'))
      .filter(Boolean);
  } else if (cleaned.includes(',')) {
    // Could be "0,7, 1" or "608, 607"
    const commaParts = cleaned.split(',').map((p) => p.trim()).filter(Boolean);
    pieces = commaParts;
  } else {
    pieces = cleaned.split(/\s+/).filter(Boolean);
  }

  if (pieces.length === 0) return null;

  const out: number[] = [];
  for (const piece of pieces) {
    const v = parseMathScalar(piece);
    if (v === null) return null;
    out.push(v);
  }
  return out;
}

function expectUnorderedScalars(
  expected: number[],
  tol: number,
  successMsg: string,
  wrongHint: string
): (raw: string) => SelfCheckResult {
  return (raw: string) => {
    const parsed = parseScalarList(raw);
    if (!parsed) {
      return {
        ok: false,
        feedback: 'Sláðu inn tölur aðskildar með kommu, t.d. a, b.',
      };
    }
    if (parsed.length !== expected.length) {
      return {
        ok: false,
        feedback: `Bjóst við ${expected.length} gildum, en fékk ${parsed.length}. ${wrongHint}`,
      };
    }
    const a = [...parsed].sort((x, y) => x - y);
    const b = [...expected].sort((x, y) => x - y);
    const matches = a.every((v, i) => Math.abs(v - b[i]) <= tol);
    return matches
      ? { ok: true, feedback: successMsg }
      : { ok: false, feedback: wrongHint };
  };
}

function expectOrderedScalars(
  expected: number[],
  tol: number,
  successMsg: string,
  wrongHint: string
): (raw: string) => SelfCheckResult {
  return (raw: string) => {
    const parsed = parseScalarList(raw);
    if (!parsed) {
      return {
        ok: false,
        feedback: 'Sláðu inn tölugildi í réttri röð aðskilin með kommu, t.d. x₁, x₂.',
      };
    }
    if (parsed.length !== expected.length) {
      return {
        ok: false,
        feedback: `Bjóst við ${expected.length} tölum í réttri röð, en fékk ${parsed.length}. ${wrongHint}`,
      };
    }
    const matches = parsed.every((v, i) => Math.abs(v - expected[i]) <= tol);
    return matches
      ? { ok: true, feedback: successMsg }
      : { ok: false, feedback: wrongHint };
  };
}

/**
 * Parses a single complex number like "-1", "3+i", "-1 - i", "4 + 2i", "2i", "-i".
 */
export function parseComplexToken(raw: string): { re: number; im: number } | null {
  const s = raw
    .trim()
    .replace(/−/g, '-')
    .replace(/,/g, '.')
    .replace(/\s+/g, '')
    .toLowerCase();

  if (!s) return null;

  // If no 'i', it's purely real
  if (!s.includes('i')) {
    const r = parseMathScalar(s);
    return r === null ? null : { re: r, im: 0 };
  }

  // Must end with 'i' or have a+bi / bi+a form; handle standard a+bi and bi+a cleanly
  // Split into additive chunks keeping signs
  const chunks: string[] = [];
  let start = 0;
  for (let i = 1; i < s.length; i++) {
    if (s[i] === '+' || s[i] === '-') {
      chunks.push(s.slice(start, i));
      start = i;
    }
  }
  chunks.push(s.slice(start));

  let re = 0;
  let im = 0;
  for (const ch of chunks) {
    if (!ch) continue;
    if (ch.includes('i')) {
      const withoutI = ch.replace(/i/g, '').replace(/\*$/, '');
      if (withoutI === '' || withoutI === '+') im += 1;
      else if (withoutI === '-') im -= 1;
      else {
        const coeff = parseMathScalar(withoutI);
        if (coeff === null) return null;
        im += coeff;
      }
    } else {
      const r = parseMathScalar(ch);
      if (r === null) return null;
      re += r;
    }
  }

  return { re, im };
}

function expectComplexValue(
  expectedRe: number,
  expectedIm: number,
  successMsg: string,
  wrongHint: string
): (raw: string) => SelfCheckResult {
  return (raw: string) => {
    const c = parseComplexToken(raw);
    if (!c) {
      return {
        ok: false,
        feedback: 'Skrifaðu svarið á forminu a + bi.',
      };
    }
    const ok =
      Math.abs(c.re - expectedRe) <= 0.05 && Math.abs(c.im - expectedIm) <= 0.05;
    return ok ? { ok: true, feedback: successMsg } : { ok: false, feedback: wrongHint };
  };
}

function expectComplexConjugatePair(
  expectedRe: number,
  expectedAbsIm: number,
  successMsg: string,
  wrongHint: string
): (raw: string) => SelfCheckResult {
  return (raw: string) => {
    const normalized = raw.trim().replace(/−/g, '-');
    // Support "2±i" or "2+-i"
    if (normalized.includes('±') || /\+\s*-/.test(normalized)) {
      const parts = normalized.split(/±|\+\s*-/);
      if (parts.length === 2) {
        const rePart = parseMathScalar(parts[0]);
        const imComp = parseComplexToken(parts[1]);
        if (
          rePart !== null &&
          imComp !== null &&
          Math.abs(rePart - expectedRe) <= 0.05 &&
          Math.abs(Math.abs(imComp.im) - expectedAbsIm) <= 0.05
        ) {
          return { ok: true, feedback: successMsg };
        }
      }
    }

    const pieces = normalized
      .split(/,|;|\bog\b/i)
      .map((p) => p.trim())
      .filter(Boolean);

    if (pieces.length !== 2) {
      return {
        ok: false,
        feedback: 'Skrifaðu bæði tvinneigingildin á forminu a + bi, a - bi (eða a ± bi).',
      };
    }

    const c1 = parseComplexToken(pieces[0]);
    const c2 = parseComplexToken(pieces[1]);
    if (!c1 || !c2) {
      return { ok: false, feedback: wrongHint };
    }

    const matchDirect =
      Math.abs(c1.re - expectedRe) <= 0.05 &&
      Math.abs(c2.re - expectedRe) <= 0.05 &&
      Math.abs(c1.im - expectedAbsIm) <= 0.05 &&
      Math.abs(c2.im + expectedAbsIm) <= 0.05;

    const matchSwapped =
      Math.abs(c1.re - expectedRe) <= 0.05 &&
      Math.abs(c2.re - expectedRe) <= 0.05 &&
      Math.abs(c1.im + expectedAbsIm) <= 0.05 &&
      Math.abs(c2.im - expectedAbsIm) <= 0.05;

    return matchDirect || matchSwapped
      ? { ok: true, feedback: successMsg }
      : { ok: false, feedback: wrongHint };
  };
}

// ==========================================
// VINNUSTOFUR 9, 10, 11 & 12 DATA
// ==========================================

export const WORKSHOPS: WorkshopSpec[] = [
  // ==========================================
  // VINNUSTOFA 9
  // ==========================================
  {
    id: 'ws9',
    number: 9,
    title: 'Vinnustofa 9',
    shortTitle: 'Vinnustofa 9',
    subtitle: 'Vídd, grunnar, hnitaskipti & P₄',
    description:
      'Gagnvirk leiðsögn við æfingadæmin úr Vinnustofu 9: Víddarsetningin, grunnar fyrir $\\text{Nul } A$, $\\text{Col } A$ og $\\text{Row } A$, hnitavigrar og hnitaskiptafylki, auk margliðurúmsins $\\mathbb{P}_4$ og afleiðuvörpunarinnar.',
    problems: [
      // ------------------------------------------
      // WS9 — Dæmi 1
      // ------------------------------------------
      {
        id: 'ws9_p1',
        number: 1,
        pillLabel: 'Dæmi 1',
        title: 'Víddarsetningin og stærð fylkis',
        sourceTag: 'Vinnustofa 9 · Dæmi 1',
        statement:
          'Gefið er fylki $A$ sem hefur myndvídd (rank) $3$ og núllvídd (nullity) $2$. Gefið dæmi um slíkt fylki og ákvarðið hvað hægt er að segja um fjölda dálka og lína í $A$.',
        statementTex: ['\\text{rank}(A) = 3, \\qquad \\text{nullity}(A) = 2'],
        visualId: 'ws9_p1',
        visualTitle: 'Forystudálkar vs. frjálsir dálkar í $A$',
        visualCaption:
          'Breyttu fjölda lína $m$ og sjáðu hvernig forystuásar ($\\text{rank}$) og frjálsar breytur ($\\text{nullity}$) ákvarða dálkafjöldann.',
        subParts: [
          {
            id: 'ws9_p1_a',
            label: 'Liður (a) · Dálkar',
            question: 'Hversu marga dálka $n$ hlýtur fylkið $A$ að hafa?',
            selfCheck: {
              kind: 'text',
              prompt: 'Tékka dálkafjöldann $n$:',
              placeholder: 'Sláðu inn heiltölu, t.d. n',
              validate: expectOrderedScalars(
                [5],
                0.05,
                '✓ Rétt! Víddarsetningin segir $n = \\text{rank}(A) + \\text{nullity}(A) = 3 + 2 = 5$ dálkar.',
                'Ekki alveg — notaðu Víddarsetninguna: fjöldi dálka = $\\text{rank}(A) + \\text{nullity}(A)$.'
              ),
            },
            hints: {
              idea: 'Sérhver dálkur í tröppuformi fylkis er annaðhvort *forystudálkur* (svarar til myndvíddar) eða *frjáls dálkur* (svarar til núllvíddar).',
              setup:
                'Beittu Víddarsetningunni fyrir $m \\times n$ fylki: $\\text{rank}(A) + \\text{nullity}(A) = n$.',
              checkpoint: 'Millitékk: Fjöldi dálka $n$ er nákvæmlega ákvarðaður sem summa tveggja talna.',
            },
            solutionSteps: [
              'Samkvæmt Víddarsetningunni gildir $\\text{rank}(A) + \\text{nullity}(A) = n$ þar sem $n$ er fjöldi dálka.',
              'Því er $n = 3 + 2 = 5$ nákvæmlega.',
            ],
            solutionTex: 'n = \\text{rank}(A) + \\text{nullity}(A) = 3 + 2 = 5',
            verificationTex:
              'A = \\begin{bmatrix} 1 & 0 & 0 & 0 & 0 \\\\ 0 & 1 & 0 & 0 & 0 \\\\ 0 & 0 & 1 & 0 & 0 \\end{bmatrix}: \\; 3\\text{ forystuásar} + 2\\text{ frjálsir} = 5\\text{ dálkar} \\;\\checkmark',
          },
          {
            id: 'ws9_p1_b',
            label: 'Liður (b) · Línur & dæmi',
            question:
              'Hvað vitum við um fjölda lína $m$ í $A$, og hvert af eftirtöldu er gilt dæmi um fylkið?',
            selfCheck: {
              kind: 'choice',
              prompt: 'Veldu réttu ályktunina um fjölda lína m og gilt dæmi:',
              options: [
                '$m \\ge 3$ (a.m.k. $3$ línur); t.d. $3 \\times 5$ fylkið $[I_3 \\mid O_{3\\times 2}]$',
                '$m = 5$ nákvæmlega, því $A$ verður að vera ferningafylki',
                '$m = 2$ nákvæmlega, því $\\text{nullity}(A) = 2$',
                '$m \\le 3$, t.d. $2 \\times 5$ fylkið $[I_2 \\mid O_{2\\times 3}]$',
              ],
              correctIndex: 0,
              successMsg:
                '✓ Hárrétt! Þar sem hver lína í tröppuformi getur að hámarki haft einn forystuás þarf a.m.k. $m \\ge 3$ línur (en getur haft fleiri núlllínur neðst).',
              errorFeedback:
                'Ekki alveg — hugsaðu um hversu margar línur þarf til að rúma $3$ forystuása (einn í hverri línu)!',
            },
            hints: {
              idea: 'Getur fylki haft $3$ forystuása ef það er bara með $2$ línur? Nei! En getur það haft aukalínur sem verða að núlllínum við Gauss-eyðingu?',
              setup:
                'Ákvarðaðu skilyrðið á $m$ út frá $\\text{rank}(A) = 3$, og smíðaðu einfaldasta mögulega $3 \\times 5$ fylkið á tröppuformi.',
              checkpoint:
                'Millitékk: Í $m \\times n$ fylki gildir alltaf $\\text{rank}(A) \\le \\min(m, n)$, svo $m \\ge 3$.',
            },
            solutionSteps: [
              'Þar sem $\\text{rank}(A) = 3$ eru $3$ forystuásar (hver í sinni línu), svo fylkið þarf a.m.k. $m \\ge 3$ línur (auk þess má bæta við eins mörgum núlllínum og maður vill).',
              'Einfalt dæmi er $3 \\times 5$ fylkið $A = \\begin{bmatrix} 1 & 0 & 0 & 0 & 0 \\\\ 0 & 1 & 0 & 0 & 0 \\\\ 0 & 0 & 1 & 0 & 0 \\end{bmatrix}$.',
            ],
            solutionTex:
              'm \\ge 3, \\qquad n = 5, \\qquad A = \\begin{bmatrix} I_3 & O_{3\\times 2} \\end{bmatrix}',
            verificationTex:
              '\\text{rank}(A) = 3,\\; \\dim(\\text{Nul } A) = 5 - 3 = 2,\\; m \\ge 3 \\;\\checkmark',
          },
        ],
      },

      // ------------------------------------------
      // WS9 — Dæmi 2
      // ------------------------------------------
      {
        id: 'ws9_p2',
        number: 2,
        pillLabel: 'Dæmi 2',
        title: 'Grunnar fyrir $\\text{Nul } A$, $\\text{Col } A$, $\\text{Row } A$ og $T_A$',
        sourceTag: 'Vinnustofa 9 · Dæmi 2',
        statement:
          'Látum $A = \\begin{bmatrix} 1 & 6 & 2 & -4 \\\\ -3 & 2 & -2 & -8 \\\\ 4 & -1 & 3 & 9 \\end{bmatrix}$ og skilgreinum $T_A(\\mathbf{x}) = A\\mathbf{x}$. Finnið grunna og víddir fyrir $\\text{Nul } A$, $\\text{Col } A$ og $\\text{Row } A$, og tilgreinið formengi, bakmengi, myndmengi og kjarna $T_A$.',
        statementTex: [
          'A = \\begin{bmatrix} 1 & 6 & 2 & -4 \\\\ -3 & 2 & -2 & -8 \\\\ 4 & -1 & 3 & 9 \\end{bmatrix}',
        ],
        visualId: 'ws9_p2',
        visualTitle: 'Dálkar $A$ spanna sléttuna $\\text{Col } A$ í $\\mathbb{R}^3$',
        visualCaption:
          'Allir fjórir dálkar fylkisins $A$ liggja í sömu $2$-víðu sléttunni $\\text{Col } A \\subseteq \\mathbb{R}^3$.',
        subParts: [
          {
            id: 'ws9_p2_a',
            label: 'Liður (a) · Víddir',
            question:
              'Setjið fylkið $A$ á rutt tröppuform (RREF) á blaði og ákvarðið $\\text{rank } A$ og $\\text{nullity } A$.',
            selfCheck: {
              kind: 'text',
              prompt: 'Tékka $\\text{rank } A$ og $\\text{nullity } A$ í réttri röð:',
              placeholder: 'Sláðu inn tvær tölur, t.d. r, k',
              validate: expectOrderedScalars(
                [2, 2],
                0.05,
                '✓ Rétt! Fyrstu tveir dálkarnir eru forystudálkar svo $\\text{rank } A = 2$, og þar sem dálkarnir eru $4$ fæst $\\text{nullity } A = 4 - 2 = 2$.',
                'Ekki alveg — teldu forystuása (rank) og frjálsar breytur (nullity) í RREF af $A$; summan á að vera $4$.'
              ),
            },
            hints: {
              idea: 'Byrjaðu á að eyða undir fyrsta forystuásnum með $R_2 \\leftarrow R_2 + 3R_1$ og $R_3 \\leftarrow R_3 - 4R_1$.',
              setup:
                'Eftir fyrsta skref fæst $R_2 = [0, 20, 4, -20]$ og $R_3 = [0, -25, -5, 25]$. Taktu eftir að báðar línurnar eru margfeldi af $[0, 1, 1/5, -1]$!',
              checkpoint:
                'Millitékk: Rutta tröppuformið er $\\begin{bmatrix} 1 & 0 & 4/5 & 2 \\\\ 0 & 1 & 1/5 & -1 \\\\ 0 & 0 & 0 & 0 \\end{bmatrix}$.',
            },
            solutionSteps: [
              'Línuaðgerðir: $R_2 + 3R_1 = [0, 20, 4, -20] \\sim [0, 1, 1/5, -1]$ og $R_3 - 4R_1 = [0, -25, -5, 25] \\sim [0, 0, 0, 0]$.',
              'Með $R_1 - 6R_2$ fæst $\\text{RREF}(A) = \\begin{bmatrix} 1 & 0 & 4/5 & 2 \\\\ 0 & 1 & 1/5 & -1 \\\\ 0 & 0 & 0 & 0 \\end{bmatrix}$.',
              'Því eru $2$ forystudálkar ($\\text{rank } A = 2$) og $2$ frjálsir dálkar ($\\text{nullity } A = 2$).',
            ],
            solutionTex:
              '\\text{RREF}(A) = \\begin{bmatrix} 1 & 0 & 4/5 & 2 \\\\ 0 & 1 & 1/5 & -1 \\\\ 0 & 0 & 0 & 0 \\end{bmatrix}, \\qquad \\text{rank } A = 2, \\;\\text{nullity } A = 2',
            verificationTex: '\\text{rank } A + \\text{nullity } A = 2 + 2 = 4\\text{ dálkar} \\;\\checkmark',
          },
          {
            id: 'ws9_p2_b',
            label: 'Liður (b) · Kjarnarúm',
            question:
              'Finnið tvo línulega óháða grunnvigra fyrir $\\text{Nul } A$ á blaði. Sláið annan grunnvigurinn inn hér til að sannreyna:',
            selfCheck: {
              kind: 'text',
              prompt: 'Tékka einn ónúll grunnvigur í $\\text{Nul } A \\subseteq \\mathbb{R}^4$:',
              placeholder: 'Sláðu inn vigur í ℝ⁴, t.d. (x₁, x₂, x₃, x₄)',
              validate: (raw: string) => {
                const parsed = parseScalarList(raw);
                if (!parsed || parsed.length !== 4) {
                  return {
                    ok: false,
                    feedback:
                      'Sláðu inn 4 hnit fyrir vigur í ℝ⁴, t.d. (x₁, x₂, x₃, x₄).',
                  };
                }
                const [x1, x2, x3, x4] = parsed;
                const normSq = x1 * x1 + x2 * x2 + x3 * x3 + x4 * x4;
                if (normSq < 1e-4) {
                  return {
                    ok: false,
                    feedback:
                      'Núllvigurinn getur aldrei verið grunnvigur — veldu ónúll vigur með því að setja frjálsa breytu í 1 (eða 5).',
                  };
                }
                const r1 = 1 * x1 + 6 * x2 + 2 * x3 - 4 * x4;
                const r2 = -3 * x1 + 2 * x2 - 2 * x3 - 8 * x4;
                const r3 = 4 * x1 - 1 * x2 + 3 * x3 + 9 * x4;
                if (Math.abs(r1) > 0.08 || Math.abs(r2) > 0.08 || Math.abs(r3) > 0.08) {
                  return {
                    ok: false,
                    feedback:
                      'Þessi vigur uppfyllir ekki $A\\mathbf{x} = \\mathbf{0}$ — athugaðu jöfnurnar $x_1 = -\\frac{4}{5}x_3 - 2x_4$ og $x_2 = -\\frac{1}{5}x_3 + x_4$.',
                  };
                }
                return {
                  ok: true,
                  feedback:
                    '✓ Flott! Vigurinn þinn uppfyllir $A\\mathbf{x} = \\mathbf{0}$. Mundu að grunnur fyrir $\\text{Nul } A$ inniheldur tvo slíka vigra, t.d. $(-4, -1, 5, 0)^T$ og $(-2, 1, 0, 1)^T$.',
                };
              },
            },
            hints: {
              idea: 'Skrifaðu forystubreyturnar $x_1, x_2$ út frá frjálsu breytunum $x_3, x_4$ og settu svo fyrst $(x_3, x_4) = (1, 0)$ (eða $(5,0)$) og svo $(0, 1)$.',
              setup:
                'Úr $\\text{RREF}(A)\\mathbf{x} = \\mathbf{0}$ fæst $x_1 = -\\frac{4}{5}x_3 - 2x_4$ og $x_2 = -\\frac{1}{5}x_3 + x_4$.',
              checkpoint:
                'Millitékk: Ef þú velur $x_3 = 5, x_4 = 0$ losnar þú við brot og færð heiltölulausn!',
            },
            solutionSteps: [
              'Stikunarform lausnar á $A\\mathbf{x} = \\mathbf{0}$: $\\mathbf{x} = x_3\\begin{bmatrix}-4/5\\\\ -1/5\\\\ 1\\\\ 0\\end{bmatrix} + x_4\\begin{bmatrix}-2\\\\ 1\\\\ 0\\\\ 1\\end{bmatrix}$.',
              'Grunnur fyrir $\\text{Nul } A$ (t.d. með heiltölum): $\\left\\{\\begin{bmatrix}-4\\\\ -1\\\\ 5\\\\ 0\\end{bmatrix}, \\begin{bmatrix}-2\\\\ 1\\\\ 0\\\\ 1\\end{bmatrix}\\right\\}$.',
            ],
            solutionTex:
              '\\text{Nul } A = \\text{Span}\\left\\{\\begin{bmatrix} -4 \\\\ -1 \\\\ 5 \\\\ 0 \\end{bmatrix},\\; \\begin{bmatrix} -2 \\\\ 1 \\\\ 0 \\\\ 1 \\end{bmatrix}\\right\\}',
            verificationTex:
              'A\\begin{bmatrix} -4 \\\\ -1 \\\\ 5 \\\\ 0 \\end{bmatrix} = \\begin{bmatrix} 0 \\\\ 0 \\\\ 0 \\end{bmatrix} \\;\\checkmark, \\qquad A\\begin{bmatrix} -2 \\\\ 1 \\\\ 0 \\\\ 1 \\end{bmatrix} = \\begin{bmatrix} 0 \\\\ 0 \\\\ 0 \\end{bmatrix} \\;\\checkmark',
          },
          {
            id: 'ws9_p2_c',
            label: 'Liður (c) · Col A, Row A & T_A',
            question:
              'Hver er rétti grunnurinn fyrir $\\text{Col } A$ og $\\text{Row } A$, og hvert er formengi, bakmengi, myndmengi og kjarni $T_A$?',
            selfCheck: {
              kind: 'choice',
              prompt: 'Veldu réttu lýsinguna:',
              options: [
                'Formengi $\\mathbb{R}^4$, bakmengi $\\mathbb{R}^3$; $\\text{Col } A$ úr upprunalegum forystudálkum $\\{(1,-3,4)^T, (6,2,-1)^T\\}$ og $\\text{Row } A$ úr ónúlllínum tröppuforms',
                'Formengi $\\mathbb{R}^3$, bakmengi $\\mathbb{R}^4$; $\\text{Col } A$ úr RREF dálkum $\\{(1,0,0)^T, (0,1,0)^T\\}$',
                'Formengi $\\mathbb{R}^4$, bakmengi $\\mathbb{R}^3$; $\\text{Col } A$ úr RREF dálkum $\\{(1,0,0)^T, (0,1,0)^T\\}$',
                'Formengi $\\mathbb{R}^4$, bakmengi $\\mathbb{R}^4$; $\\text{Row } A$ inniheldur vigra í $\\mathbb{R}^3$',
              ],
              correctIndex: 0,
              successMsg:
                '✓ Hárrétt! Línuaðgerðir BREYTA dálkarúminu, svo fyrir $\\text{Col } A$ verður alltaf að taka dálka úr *upprunalega* fylkinu $A$ (en línurnar í RREF gefa réttan grunn fyrir $\\text{Row } A$).',
              errorFeedback:
                'Passaðu prófgildruna: $A$ er $3 \\times 4$ svo $T_A: \\mathbb{R}^4 \\to \\mathbb{R}^3$, og fyrir $\\text{Col } A$ máttu ALDREI taka dálka úr tröppuforminu!',
            },
            hints: {
              idea: 'Fyrir $m \\times n$ fylki fer $T_A$ úr $\\mathbb{R}^n$ í $\\mathbb{R}^m$. Mundu hvaða hlutrúm haldast óbreytt við línuaðgerðir og hver ekki!',
              setup:
                'Athugaðu stærð $A$ ($3 \\times 4$). Forðastu algengu villuna: línuaðgerðir varðveita $\\text{Row } A$ og $\\text{Nul } A$, en varðveita *aðeins línuhæði dálka* í $\\text{Col } A$.',
              checkpoint:
                'Millitékk: Myndmengi $T_A$ er $\\text{Col } A \\subseteq \\mathbb{R}^3$ og kjarni $T_A$ er $\\text{Nul } A \\subseteq \\mathbb{R}^4$.',
            },
            solutionSteps: [
              'Fyrir $\\text{Col } A$: tökum 1. og 2. dálk úr **upprunalega** $A$: $\\left\\{\\begin{bmatrix}1\\\\ -3\\\\ 4\\end{bmatrix}, \\begin{bmatrix}6\\\\ 2\\\\ -1\\end{bmatrix}\\right\\}$.',
              'Fyrir $\\text{Row } A$: tökum ónúll línur í RREF: $\\{(1, 0, 4/5, 2),\\; (0, 1, 1/5, -1)\\}$.',
              '$T_A: \\mathbb{R}^4 \\to \\mathbb{R}^3$ hefur formengi $\\mathbb{R}^4$, bakmengi $\\mathbb{R}^3$, myndmengi $\\text{Col } A$ (vídd $2$) og kjarna $\\text{Nul } A$ (vídd $2$).',
            ],
            solutionTex:
              '\\text{Col } A = \\text{Span}\\left\\{\\begin{bmatrix}1\\\\-3\\\\4\\end{bmatrix},\\begin{bmatrix}6\\\\2\\\\-1\\end{bmatrix}\\right\\}, \\quad \\text{Row } A = \\text{Span}\\{(1,0,\\tfrac{4}{5},2),(0,1,\\tfrac{1}{5},-1)\\}',
            verificationTex:
              '\\dim(\\text{Col } A) = \\dim(\\text{Row } A) = 2,\\quad T_A:\\mathbb{R}^4 \\to \\mathbb{R}^3 \\;\\checkmark',
          },
        ],
      },

      // ------------------------------------------
      // WS9 — Dæmi 3
      // ------------------------------------------
      {
        id: 'ws9_p3',
        number: 3,
        pillLabel: 'Dæmi 3',
        title: '$\\mathcal{B}$-hnit og hnitaskiptafylki í $\\mathbb{R}^2$',
        sourceTag: 'Vinnustofa 9 · Dæmi 3',
        statement:
          'Látum $\\mathcal{B} = \\{(1, 1), (2, -1)\\}$ í $\\mathbb{R}^2$ og $\\mathbf{x} = (3, 2)$. (a) Sýnið að $\\mathcal{B}$ sé grunnur fyrir $\\mathbb{R}^2$, (b) finnið hnitavigurinn $[\\mathbf{x}]_{\\mathcal{B}}$, og (c) skrifið upp hnitaskiptafylkin $P_{\\mathcal{B}} = P_{E\\leftarrow\\mathcal{B}}$ og $P_{\\mathcal{B}}^{-1} = P_{\\mathcal{B}\\leftarrow E}$.',
        statementTex: [
          '\\mathcal{B} = \\left\\{\\begin{bmatrix} 1 \\\\ 1 \\end{bmatrix}, \\begin{bmatrix} 2 \\\\ -1 \\end{bmatrix}\\right\\}, \\qquad \\mathbf{x} = \\begin{bmatrix} 3 \\\\ 2 \\end{bmatrix}',
        ],
        visualId: 'ws9_p3',
        visualTitle: 'Skáhallt $\\mathcal{B}$-hnitakerfi og vigurinn $\\mathbf{x}=(3,2)$',
        visualCaption:
          'Græna netið sýnir grunnvigrana í $\\mathcal{B}$. Þegar þú finnur $[\\mathbf{x}]_{\\mathcal{B}}$ birtast samsíðungshlutarnir á myndinni.',
        subParts: [
          {
            id: 'ws9_p3_a',
            label: 'Liður (a) · Ákveða',
            question:
              'Myndið fylkið $P_{\\mathcal{B}}$ úr grunnvigrunum og reiknið ákveðuna $\\det P_{\\mathcal{B}}$ til að sýna að $\\mathcal{B}$ sé grunnur fyrir $\\mathbb{R}^2$.',
            selfCheck: {
              kind: 'text',
              prompt: 'Tékka $\\det P_{\\mathcal{B}}$:',
              placeholder: 'Sláðu inn tölu, t.d. d',
              validate: expectOrderedScalars(
                [-3],
                0.05,
                '✓ Rétt! $\\det P_{\\mathcal{B}} = (1)(-1) - (2)(1) = -3 \\neq 0$, svo vigrarnir eru línulega óháðir og mynda grunn fyrir $\\mathbb{R}^2$.',
                'Ekki alveg — settu grunnvigrana sem dálka í $P_{\\mathcal{B}} = \\begin{bmatrix}1 & 2\\\\ 1 & -1\\end{bmatrix}$ og reiknaðu $ad - bc$.'
              ),
            },
            hints: {
              idea: 'Tveir vigrar í $\\mathbb{R}^2$ mynda grunn þá og því aðeins að ákveða fylkisins sem þeir mynda sé frábrugðin $0$.',
              setup: 'Reiknaðu $\\det\\begin{bmatrix} 1 & 2 \\\\ 1 & -1 \\end{bmatrix}$.',
              checkpoint: 'Millitékk: Talan er neikvæð heiltala frábrugðin núlli.',
            },
            solutionSteps: [
              'Fylkið $P_{\\mathcal{B}} = \\begin{bmatrix} 1 & 2 \\\\ 1 & -1 \\end{bmatrix}$ hefur $\\det P_{\\mathcal{B}} = 1(-1) - 2(1) = -3 \\neq 0$.',
              'Þar sem $\\mathcal{B}$ samanstendur af $2$ línulega óháðum vigrum í $\\mathbb{R}^2$ er $\\mathcal{B}$ grunnur.',
            ],
            solutionTex:
              '\\det P_{\\mathcal{B}} = \\det\\begin{bmatrix} 1 & 2 \\\\ 1 & -1 \\end{bmatrix} = -3 \\neq 0',
            verificationTex: '2\\text{ óháðir vigrar í } \\mathbb{R}^2 \\implies \\mathcal{B}\\text{ er grunnur} \\;\\checkmark',
          },
          {
            id: 'ws9_p3_b',
            label: 'Liður (b) · Hnitavigur',
            question:
              'Finnið $\\mathcal{B}$-hnitavigurinn $[\\mathbf{x}]_{\\mathcal{B}} = (c_1, c_2)^T$ fyrir $\\mathbf{x} = (3, 2)$.',
            selfCheck: {
              kind: 'text',
              prompt: 'Tékka $[\\mathbf{x}]_{\\mathcal{B}}$ (má nota almenn brot):',
              placeholder: 't.d. p/q, r/s',
              validate: expectOrderedScalars(
                [7 / 3, 1 / 3],
                0.05,
                '✓ Hárrétt! $[\\mathbf{x}]_{\\mathcal{B}} = \\left(\\frac{7}{3}, \\frac{1}{3}\\right)^T$, þ.e. $\\frac{7}{3}(1,1) + \\frac{1}{3}(2,-1) = (3,2)$.',
                'Ekki alveg — leystu $c_1 + 2c_2 = 3$ og $c_1 - c_2 = 2$ (eða margfaldaðu $P_{\\mathcal{B}}^{-1}\\mathbf{x}$).'
              ),
            },
            hints: {
              idea: 'Jafnan $[\\mathbf{x}]_{\\mathcal{B}} = (c_1, c_2)^T$ þýðir einfaldlega að $c_1\\mathbf{b}_1 + c_2\\mathbf{b}_2 = \\mathbf{x}$.',
              setup:
                'Leystu jöfnuhneppið $c_1 + 2c_2 = 3$ og $c_1 - c_2 = 2$ með því að draga seinni jöfnuna frá hinni fyrri.',
              checkpoint: 'Millitékk: $3c_2 = 1 \\implies c_2 = \\frac{1}{3}$.',
            },
            solutionSteps: [
              'Leysum $c_1 + 2c_2 = 3$ og $c_1 - c_2 = 2$.',
              'Frádráttur gefur $3c_2 = 1 \\implies c_2 = \\frac{1}{3}$, og þá er $c_1 = 2 + c_2 = \\frac{7}{3}$.',
            ],
            solutionTex:
              '[\\mathbf{x}]_{\\mathcal{B}} = \\begin{bmatrix} 7/3 \\\\ 1/3 \\end{bmatrix}',
            verificationTex:
              '\\frac{7}{3}\\begin{bmatrix} 1 \\\\ 1 \\end{bmatrix} + \\frac{1}{3}\\begin{bmatrix} 2 \\\\ -1 \\end{bmatrix} = \\begin{bmatrix} 9/3 \\\\ 6/3 \\end{bmatrix} = \\begin{bmatrix} 3 \\\\ 2 \\end{bmatrix} \\;\\checkmark',
          },
          {
            id: 'ws9_p3_c',
            label: 'Liður (c) · Hnitaskiptafylki',
            question:
              'Hver eru hnitaskiptafylkin $P_{\\mathcal{B}} = P_{E\\leftarrow\\mathcal{B}}$ (úr $\\mathcal{B}$ í staðalgrunn) og $P_{\\mathcal{B}}^{-1} = P_{\\mathcal{B}\\leftarrow E}$ (úr staðalgrunni í $\\mathcal{B}$)?',
            selfCheck: {
              kind: 'choice',
              prompt: 'Veldu rétta parið:',
              options: [
                '$P_{\\mathcal{B}} = \\begin{bmatrix} 1 & 2 \\\\ 1 & -1 \\end{bmatrix}, \\quad P_{\\mathcal{B}}^{-1} = \\frac{1}{3}\\begin{bmatrix} 1 & 2 \\\\ 1 & -1 \\end{bmatrix}$',
                '$P_{\\mathcal{B}} = \\frac{1}{3}\\begin{bmatrix} 1 & 2 \\\\ 1 & -1 \\end{bmatrix}, \\quad P_{\\mathcal{B}}^{-1} = \\begin{bmatrix} 1 & 2 \\\\ 1 & -1 \\end{bmatrix}$',
                '$P_{\\mathcal{B}} = \\begin{bmatrix} 1 & 1 \\\\ 2 & -1 \\end{bmatrix}, \\quad P_{\\mathcal{B}}^{-1} = \\frac{1}{3}\\begin{bmatrix} 1 & 1 \\\\ 2 & -1 \\end{bmatrix}$',
                '$P_{\\mathcal{B}} = \\begin{bmatrix} 1 & 2 \\\\ 1 & -1 \\end{bmatrix}, \\quad P_{\\mathcal{B}}^{-1} = -\\frac{1}{3}\\begin{bmatrix} 1 & 2 \\\\ 1 & -1 \\end{bmatrix}$',
              ],
              correctIndex: 0,
              successMsg:
                '✓ Rétt! Taktu eftir hvað það er skemmtilegt að $P_{\\mathcal{B}}$ er samhverft og $P_{\\mathcal{B}}^{-1} = \\frac{1}{3}P_{\\mathcal{B}}$ (því $P_{\\mathcal{B}}^2 = 3I_2$)!',
              errorFeedback:
                'Ekki alveg — grunnvigrarnir fara sem *dálkar* í $P_{\\mathcal{B}}$ og notaðu andhverfuformúluna með $\\det = -3$.',
            },
            hints: {
              idea: '$P_{E\\leftarrow\\mathcal{B}}$ hefur einfaldlega grunnvigrana $\\mathbf{b}_1, \\mathbf{b}_2$ sem dálka sína, og $P_{\\mathcal{B}\\leftarrow E}$ er andhverfa þess.',
              setup:
                '$P_{\\mathcal{B}}^{-1} = \\frac{1}{-3}\\begin{bmatrix} -1 & -2 \\\\ -1 & 1 \\end{bmatrix}$. Dragðu mínusinn inn í fylkið!',
              checkpoint:
                'Millitékk: Prófathugaðu að $P_{\\mathcal{B}}^{-1}\\begin{bmatrix} 3 \\\\ 2 \\end{bmatrix} = \\begin{bmatrix} 7/3 \\\\ 1/3 \\end{bmatrix}$.',
            },
            solutionSteps: [
              '$P_{\\mathcal{B}} = P_{E\\leftarrow\\mathcal{B}} = \\begin{bmatrix} 1 & 2 \\\\ 1 & -1 \\end{bmatrix}$.',
              '$P_{\\mathcal{B}}^{-1} = P_{\\mathcal{B}\\leftarrow E} = -\\frac{1}{3}\\begin{bmatrix} -1 & -2 \\\\ -1 & 1 \\end{bmatrix} = \\frac{1}{3}\\begin{bmatrix} 1 & 2 \\\\ 1 & -1 \\end{bmatrix}$.',
            ],
            solutionTex:
              'P_{E\\leftarrow\\mathcal{B}} = \\begin{bmatrix} 1 & 2 \\\\ 1 & -1 \\end{bmatrix}, \\qquad P_{\\mathcal{B}\\leftarrow E} = \\frac{1}{3}\\begin{bmatrix} 1 & 2 \\\\ 1 & -1 \\end{bmatrix}',
            verificationTex:
              '\\frac{1}{3}\\begin{bmatrix} 1 & 2 \\\\ 1 & -1 \\end{bmatrix}\\begin{bmatrix} 3 \\\\ 2 \\end{bmatrix} = \\frac{1}{3}\\begin{bmatrix} 7 \\\\ 1 \\end{bmatrix} = [\\mathbf{x}]_{\\mathcal{B}} \\;\\checkmark',
          },
        ],
      },

      // ------------------------------------------
      // WS9 — Dæmi 4
      // ------------------------------------------
      {
        id: 'ws9_p4',
        number: 4,
        pillLabel: 'Dæmi 4',
        title: 'Fjórir punktar $(\\pm 1, \\pm 1)$: Tveir grunnar & hnitaskipti',
        sourceTag: 'Vinnustofa 9 · Dæmi 4',
        statement:
          'Skiptið menginu $\\{(1,1),\\; (1,-1),\\; (-1,1),\\; (-1,-1)\\}$ í tvo grunna $\\mathcal{B}$ og $\\mathcal{C}$ fyrir $\\mathbb{R}^2$, og reiknið hnitaskiptafylkið $P_{\\mathcal{C}\\leftarrow\\mathcal{B}}$ á milli þeirra.',
        statementTex: [
          'S = \\{(1,1),\\; (1,-1),\\; (-1,1),\\; (-1,-1)\\} \\subseteq \\mathbb{R}^2',
        ],
        visualId: 'ws9_p4',
        visualTitle: 'Gættu þess að velja ekki samsíða vigra í sama grunn!',
        visualCaption:
          'Andstæð horn í einingarferningnum liggja á sömu línu gegnum núllpunkt ($y=x$ eða $y=-x$) og eru því línulega háð.',
        subParts: [
          {
            id: 'ws9_p4_a',
            label: 'Liður (a) · Skipting í grunna',
            question:
              'Hver af eftirtöldum skiptingum á $S$ gefur **tvo gilda grunna** $\\mathcal{B}$ og $\\mathcal{C}$ fyrir $\\mathbb{R}^2$?',
            selfCheck: {
              kind: 'choice',
              prompt: 'Veldu gilda skiptingu í tvo grunna:',
              options: [
                '$\\mathcal{B} = \\{(1,1),\\; (1,-1)\\}$ og $\\mathcal{C} = \\{(-1,1),\\; (-1,-1)\\}$',
                '$\\mathcal{B} = \\{(1,1),\\; (-1,-1)\\}$ og $\\mathcal{C} = \\{(1,-1),\\; (-1,1)\\}$',
                '$\\mathcal{B} = \\{(1,1),\\; (-1,-1)\\}$ og $\\mathcal{C} = \\{(1,-1),\\; (-1,-1)\\}$',
                'Allar skiptingar í tvö pör mynda grunna fyrir $\\mathbb{R}^2$',
              ],
              correctIndex: 0,
              successMsg:
                '✓ Rétt! Gildran er að para saman andstæða vigra $(1,1)$ og $(-1,-1)$ (eða $(1,-1)$ og $(-1,1)$) sem eru línulega háðir ($\\det = 0$).',
              errorFeedback:
                'Passaðu gildruna! Athugaðu hvort einhver pör séu margfeldi hvert af öðru: $(-1,-1) = -(1,1)$!',
            },
            hints: {
              idea: 'Tveir vigrar í $\\mathbb{R}^2$ eru línulega háðir ef annar er margfeldi af hinum (liggja á sömu línu gegnum upphafspunktinn).',
              setup:
                'Taktu eftir að $(-1,-1) = -1\\cdot(1,1)$ og $(-1,1) = -1\\cdot(1,-1)$. Hver grunnur verður því að taka einn vigur úr hvoru andstæðuparinu.',
              checkpoint:
                'Millitékk: $\\det\\begin{bmatrix}1 & 1\\\\ 1 & -1\\end{bmatrix} = -2 \\neq 0$ og $\\det\\begin{bmatrix}-1 & -1\\\\ 1 & -1\\end{bmatrix} = 2 \\neq 0$.',
            },
            solutionSteps: [
              'Skoðum samsíða pör: $(-1,-1) = -(1,1)$ og $(-1,1) = -(1,-1)$, svo þau mega *ekki* fara saman í grunn.',
              'Gild skipting er t.d. $\\mathcal{B} = \\{(1,1), (1,-1)\\}$ og $\\mathcal{C} = \\{(-1,1), (-1,-1)\\}$ (þar sem $\\det P_{\\mathcal{B}} = -2 \\neq 0$ og $\\det P_{\\mathcal{C}} = 2 \\neq 0$).',
            ],
            solutionTex:
              '\\mathcal{B} = \\{(1,1),\\; (1,-1)\\}, \\qquad \\mathcal{C} = \\{(-1,1),\\; (-1,-1)\\}',
            verificationTex:
              '\\det\\begin{bmatrix} 1 & 1 \\\\ 1 & -1 \\end{bmatrix} = -2 \\neq 0, \\qquad \\det\\begin{bmatrix} -1 & -1 \\\\ 1 & -1 \\end{bmatrix} = 2 \\neq 0 \\;\\checkmark',
          },
          {
            id: 'ws9_p4_b',
            label: 'Liður (b) · Hnitaskiptafylkið',
            question:
              'Notum skiptinguna $\\mathcal{B} = \\{(1,1), (1,-1)\\}$ og $\\mathcal{C} = \\{(-1,1), (-1,-1)\\}$. Reiknið hnitaskiptafylkið $P_{\\mathcal{C}\\leftarrow\\mathcal{B}}$.',
            selfCheck: {
              kind: 'text',
              prompt: 'Tékka stökin fjögur í $P_{\\mathcal{C}\\leftarrow\\mathcal{B}}$ línu fyrir línu:',
              placeholder: 'Sláðu inn 4 tölur, t.d. a, b, c, d',
              validate: expectOrderedScalars(
                [0, -1, -1, 0],
                0.05,
                '✓ Rétt! $P_{\\mathcal{C}\\leftarrow\\mathcal{B}} = \\begin{bmatrix} 0 & -1 \\\\ -1 & 0 \\end{bmatrix}$ því $\\mathbf{b}_1 = -\\mathbf{c}_2$ og $\\mathbf{b}_2 = -\\mathbf{c}_1$!',
                'Ekki alveg — athugaðu að $(1,1) = 0(-1,1) - 1(-1,-1)$ og $(1,-1) = -1(-1,1) + 0(-1,-1)$ (eða reiknaðu $P_{\\mathcal{C}}^{-1} P_{\\mathcal{B}}$).'
              ),
            },
            hints: {
              idea: 'Dálkar $P_{\\mathcal{C}\\leftarrow\\mathcal{B}}$ eru $\\mathcal{C}$-hnit grunnvigranna í $\\mathcal{B}$: $\\left[[\\mathbf{b}_1]_{\\mathcal{C}} \\;\\; [\\mathbf{b}_2]_{\\mathcal{C}}\\right]$ (eða notaðu $P_{\\mathcal{C}}^{-1}P_{\\mathcal{B}}$).',
              setup:
                'Skrifaðu $\\mathbf{b}_1 = (1,1)$ og $\\mathbf{b}_2 = (1,-1)$ út frá $\\mathbf{c}_1 = (-1,1)$ og $\\mathbf{c}_2 = (-1,-1)$. (Vísbending: skoðaðu formerkin!)',
              checkpoint:
                'Millitékk: $\\mathbf{b}_1 = -\\mathbf{c}_2$ svo fyrsti dálkur er $(0, -1)^T$.',
            },
            solutionSteps: [
              'Sjáum beint að $\\mathbf{b}_1 = (1,1) = 0\\mathbf{c}_1 - 1\\mathbf{c}_2$ og $\\mathbf{b}_2 = (1,-1) = -1\\mathbf{c}_1 + 0\\mathbf{c}_2$.',
              'Því er $P_{\\mathcal{C}\\leftarrow\\mathcal{B}} = \\begin{bmatrix} 0 & -1 \\\\ -1 & 0 \\end{bmatrix}$ (og eins má reikna $P_{\\mathcal{C}}^{-1}P_{\\mathcal{B}} = \\frac{1}{2}\\begin{bmatrix}-1 & 1\\\\ -1 & -1\\end{bmatrix}\\begin{bmatrix}1 & 1\\\\ 1 & -1\\end{bmatrix}$).',
            ],
            solutionTex:
              'P_{\\mathcal{C}\\leftarrow\\mathcal{B}} = \\begin{bmatrix} 0 & -1 \\\\ -1 & 0 \\end{bmatrix}',
            verificationTex:
              'P_{\\mathcal{C}} P_{\\mathcal{C}\\leftarrow\\mathcal{B}} = \\begin{bmatrix} -1 & -1 \\\\ 1 & -1 \\end{bmatrix}\\begin{bmatrix} 0 & -1 \\\\ -1 & 0 \\end{bmatrix} = \\begin{bmatrix} 1 & 1 \\\\ 1 & -1 \\end{bmatrix} = P_{\\mathcal{B}} \\;\\checkmark',
          },
        ],
      },

      // ------------------------------------------
      // WS9 — Dæmi 5
      // ------------------------------------------
      {
        id: 'ws9_p5',
        number: 5,
        pillLabel: 'Dæmi 5',
        title: 'Samband fylkjanna $A_{\\mathcal{B}}$ og $A_{\\mathcal{C}}$ (Líkingarsamband)',
        sourceTag: 'Vinnustofa 9 · Dæmi 5',
        statement:
          'Látum $T: V \\to V$ vera línulega vörpun og $\\mathcal{B}, \\mathcal{C}$ vera tvo grunna fyrir $V$. Látum $A_{\\mathcal{B}} = [T]_{\\mathcal{B}}$ og $A_{\\mathcal{C}} = [T]_{\\mathcal{C}}$ vera fylki $T$ m.t.t. hvors grunns. Sýnið fram á sambandið á milli $A_{\\mathcal{C}}$ og $A_{\\mathcal{B}}$.',
        statementTex: [
          '[T(\\mathbf{x})]_{\\mathcal{B}} = A_{\\mathcal{B}}[\\mathbf{x}]_{\\mathcal{B}}, \\qquad [T(\\mathbf{x})]_{\\mathcal{C}} = A_{\\mathcal{C}}[\\mathbf{x}]_{\\mathcal{C}}',
        ],
        visualId: 'ws9_p5',
        visualTitle: 'Vixlmynd (Commutative Diagram) fyrir grunnaskipti',
        visualCaption:
          'Smelltu í gegnum skrefin þrjú til að fylgja hvernig $[\\mathbf{x}]_{\\mathcal{C}}$ breytist í $[T(\\mathbf{x})]_{\\mathcal{C}}$ í gegnum grunninn $\\mathcal{B}$.',
        subParts: [
          {
            id: 'ws9_p5_a',
            label: 'Liður (a) · Útleiðsla',
            question:
              'Rekjið leiðina frá $[\\mathbf{x}]_{\\mathcal{C}}$ yfir í $[T(\\mathbf{x})]_{\\mathcal{C}}$ í gegnum $A_{\\mathcal{B}}$ og hnitaskiptafylkin. Hver verður jafnan fyrir $A_{\\mathcal{C}}$?',
            selfCheck: {
              kind: 'choice',
              prompt: 'Hvert er rétta sambandið fyrir A_C út frá A_B?',
              options: [
                '$A_{\\mathcal{C}} = P_{\\mathcal{C}\\leftarrow\\mathcal{B}}\\, A_{\\mathcal{B}}\\, P_{\\mathcal{B}\\leftarrow\\mathcal{C}}$',
                '$A_{\\mathcal{C}} = P_{\\mathcal{B}\\leftarrow\\mathcal{C}}\\, A_{\\mathcal{B}}\\, P_{\\mathcal{C}\\leftarrow\\mathcal{B}}$',
                '$A_{\\mathcal{C}} = A_{\\mathcal{B}}\\, P_{\\mathcal{C}\\leftarrow\\mathcal{B}}$',
                '$A_{\\mathcal{C}} = P_{\\mathcal{C}\\leftarrow\\mathcal{B}}\\, A_{\\mathcal{B}}$',
              ],
              correctIndex: 0,
              successMsg:
                '✓ Hárrétt! Lestu frá hægri til vinstri eins og vörpunarsamskeytingu: fyrst $\\mathcal{C} \\to \\mathcal{B}$, svo $A_{\\mathcal{B}}$, og loks $\\mathcal{B} \\to \\mathcal{C}$.',
              errorFeedback:
                'Mundu röð fylkjamargföldunar! Það fylki sem verkar *fyrst* á $[\\mathbf{x}]_{\\mathcal{C}}$ verður að standa lengst til *hægri*.',
            },
            hints: {
              idea: 'Byrjaðu á $[\\mathbf{x}]_{\\mathcal{C}}$, breyttu yfir í $\\mathcal{B}$-hnit, beittu $A_{\\mathcal{B}}$, og breyttu aftur til baka í $\\mathcal{C}$-hnit.',
              setup:
                'Skrifaðu út skrefin: $[\\mathbf{x}]_{\\mathcal{B}} = P_{\\mathcal{B}\\leftarrow\\mathcal{C}}[\\mathbf{x}]_{\\mathcal{C}}$, þá $[T(\\mathbf{x})]_{\\mathcal{B}} = A_{\\mathcal{B}}[\\mathbf{x}]_{\\mathcal{B}}$, og loks $[T(\\mathbf{x})]_{\\mathcal{C}} = P_{\\mathcal{C}\\leftarrow\\mathcal{B}}[T(\\mathbf{x})]_{\\mathcal{B}}$.',
              checkpoint:
                'Millitékk: Með $P = P_{\\mathcal{B}\\leftarrow\\mathcal{C}}$ má rita jöfnuna sem $A_{\\mathcal{C}} = P^{-1} A_{\\mathcal{B}} P$ (líkingarsamband fylkja).',
            },
            solutionSteps: [
              'Fyrst breytum við úr $\\mathcal{C}$ í $\\mathcal{B}$: $[\\mathbf{x}]_{\\mathcal{B}} = P_{\\mathcal{B}\\leftarrow\\mathcal{C}}[\\mathbf{x}]_{\\mathcal{C}}$.',
              'Næst beitum við $A_{\\mathcal{B}}$: $[T(\\mathbf{x})]_{\\mathcal{B}} = A_{\\mathcal{B}} P_{\\mathcal{B}\\leftarrow\\mathcal{C}}[\\mathbf{x}]_{\\mathcal{C}}$.',
              'Að lokum breytum við úr $\\mathcal{B}$ aftur í $\\mathcal{C}$: $[T(\\mathbf{x})]_{\\mathcal{C}} = P_{\\mathcal{C}\\leftarrow\\mathcal{B}} A_{\\mathcal{B}} P_{\\mathcal{B}\\leftarrow\\mathcal{C}}[\\mathbf{x}]_{\\mathcal{C}}$.',
            ],
            solutionTex:
              'A_{\\mathcal{C}} = P_{\\mathcal{C}\\leftarrow\\mathcal{B}}\\, A_{\\mathcal{B}}\\, P_{\\mathcal{B}\\leftarrow\\mathcal{C}} = \\left(P_{\\mathcal{B}\\leftarrow\\mathcal{C}}\\right)^{-1} A_{\\mathcal{B}}\\, P_{\\mathcal{B}\\leftarrow\\mathcal{C}}',
            verificationTex:
              '\\mathcal{C} \\xrightarrow{P_{\\mathcal{B}\\leftarrow\\mathcal{C}}} \\mathcal{B} \\xrightarrow{A_{\\mathcal{B}}} \\mathcal{B} \\xrightarrow{P_{\\mathcal{C}\\leftarrow\\mathcal{B}}} \\mathcal{C} \\;\\checkmark',
          },
          {
            id: 'ws9_p5_b',
            label: 'Liður (b) · Brú í hornalínugeringu',
            question:
              'Hvað fæst í sérstaka tilfellinu þegar $\\mathcal{B} = E$ (staðalgrunnur svo $A_{\\mathcal{B}} = A$) og $\\mathcal{C}$ samanstendur af **eiginvigrum** $A$ (þannig að $A_{\\mathcal{C}} = D$ er hornalínufylki)?',
            selfCheck: {
              kind: 'choice',
              prompt: 'Hvaða fræga formúla birtist beint út úr sambandinu?',
              options: [
                '$A = P D P^{-1}$ þar sem $P = P_{E\\leftarrow\\mathcal{C}}$ hefur eiginvigrana sem dálka',
                '$D = P A P^{-1}$ þar sem $P = P_{E\\leftarrow\\mathcal{C}}$ hefur eigingildin á hornalínunni',
                '$A = P D P^T$ gildir fyrir öll $n \\times n$ fylki óháð eiginvigrum',
                '$A_{\\mathcal{C}} = A_{\\mathcal{B}}$ gildir alltaf óháð vali á grunni',
              ],
              correctIndex: 0,
              successMsg:
                '✓ Einmitt! Hornalínugering ($A = PDP^{-1}$) er ekkert annað en hnitaskiptiformúlan þegar skipt er yfir í grunn af eiginvigrum!',
              errorFeedback:
                'Stingdu inn $A_{\\mathcal{B}} = A$, $A_{\\mathcal{C}} = D$ og $P = P_{E\\leftarrow\\mathcal{C}}$ í jöfnuna $D = P^{-1} A P$ og einangraðu $A$.',
            },
            hints: {
              idea: 'Í grunni af eiginvigrum $\\mathbf{v}_1, \\dots, \\mathbf{v}_n$ uppfyllir sérhver grunnvigur $T(\\mathbf{v}_j) = \\lambda_j \\mathbf{v}_j$, svo $[T]_{\\mathcal{C}} = D$ verður hornalínufylki!',
              setup:
                'Settu $A_E = A$, $A_{\\mathcal{C}} = D$ og $P = P_{E\\leftarrow\\mathcal{C}}$ inn í $D = P_{\\mathcal{C}\\leftarrow E} A P_{E\\leftarrow\\mathcal{C}} = P^{-1} A P$.',
              checkpoint: 'Millitékk: Margfaldaðu frá vinstri með $P$ og frá hægri með $P^{-1}$.',
            },
            solutionSteps: [
              'Með $A_{\\mathcal{B}} = A$, $A_{\\mathcal{C}} = D$ og $P = P_{E\\leftarrow\\mathcal{C}}$ verður $D = P^{-1} A P$.',
              'Þegar við einangrum $A$ fæst $A = P D P^{-1}$, sem er nákvæmlega hornalínugeringin.',
            ],
            solutionTex: 'D = P^{-1} A P \\iff A = P D P^{-1}',
            verificationTex:
              'A P = P D \\iff A\\mathbf{v}_j = \\lambda_j \\mathbf{v}_j \\;(\\text{fyrir alla dálka } P) \\;\\checkmark',
          },
        ],
      },

      // ------------------------------------------
      // WS9 — Dæmi 6
      // ------------------------------------------
      {
        id: 'ws9_p6',
        number: 6,
        pillLabel: 'Dæmi 6 · P₄',
        title: 'Margliðurúmið $\\mathbb{P}_4$ og afleiðuvörpunin $D$',
        sourceTag: 'Vinnustofa 9 · Dæmi 6',
        statement:
          'Skoðum margliðurúmið $\\mathbb{P}_4$ (öll margliður af stigi $\\le 4$) og línulegu vörpunina $D: \\mathbb{P}_4 \\to \\mathbb{P}_4$, $D(f) = f\'$. Vinnið alla liði (a)–(f) m.t.t. staðalgrunnsins $\\mathcal{E} = \\{1, x, x^2, x^3, x^4\\}$.',
        statementTex: [
          '\\mathcal{E} = \\{1, x, x^2, x^3, x^4\\}, \\qquad f(x) = 3x^4 - 2x^3 + 5x - 7, \\qquad D(f) = f\'',
        ],
        visualId: 'ws9_p6',
        visualTitle: 'Afleiðuvörpunin $D$: Fasti $+C$ hverfur í núll!',
        visualCaption:
          'Færðu fasta liðinn $C$ upp og niður! Grafið $f(x)+C$ færist lóðrétt, en afleiðan $f\'(x)$ helst óbreytt (stofnfallið er ekki ótvírætt ákvarðað).',
        subParts: [
          {
            id: 'ws9_p6_a',
            label: 'Liður (a) · Vídd P₄',
            question: 'Tilgreinið grunn og ákvarðið vídd margliðurúmsins $\\mathbb{P}_4$.',
            selfCheck: {
              kind: 'text',
              prompt: 'Tékka víddina $\\dim \\mathbb{P}_4$:',
              placeholder: 'Sláðu inn vídd, t.d. d',
              validate: (raw: string) => {
                const parsed = parseScalarList(raw);
                if (!parsed || parsed.length !== 1) {
                  return {
                    ok: false,
                    feedback: 'Sláðu inn eina heiltölu fyrir víddina, t.d. d.',
                  };
                }
                if (Math.abs(parsed[0] - 4) <= 0.05) {
                  return {
                    ok: false,
                    feedback:
                      'Algeng gildra! Teldu stök staðalgrunnsins $\\{1, x, x^2, x^3, x^4\\}$ — fastaliðurinn $1 = x^0$ bætir við einni vídd!',
                  };
                }
                return Math.abs(parsed[0] - 5) <= 0.05
                  ? {
                      ok: true,
                      feedback:
                        '✓ Rétt! $\\dim \\mathbb{P}_4 = 5$ því grunnurinn $\\{1, x, x^2, x^3, x^4\\}$ inniheldur $5$ einliður (almennt $\\dim \\mathbb{P}_n = n + 1$).',
                    }
                  : {
                      ok: false,
                      feedback: 'Ekki alveg — teldu fjölda vigra í $\\mathcal{E} = \\{1, x, x^2, x^3, x^4\\}$.',
                    };
              },
            },
            hints: {
              idea: 'Staðalgrunnur $\\mathbb{P}_n$ inniheldur öll veldi frá $x^0 = 1$ upp í $x^n$.',
              setup: 'Teldu fjölda staka í $\\mathcal{E} = \\{1, x, x^2, x^3, x^4\\}$.',
              checkpoint: 'Millitékk: Almennt gildir $\\dim \\mathbb{P}_n = n + 1$.',
            },
            solutionSteps: [
              'Staðalgrunnur fyrir $\\mathbb{P}_4$ er $\\mathcal{E} = \\{1, x, x^2, x^3, x^4\\}$, sem eru $5$ línulega óháðar margliður.',
              'Því er $\\dim \\mathbb{P}_4 = 5$.',
            ],
            solutionTex:
              '\\mathcal{E} = \\{1, x, x^2, x^3, x^4\\}, \\qquad \\dim \\mathbb{P}_4 = 5',
            verificationTex: 'c_0\\cdot 1 + c_1 x + c_2 x^2 + c_3 x^3 + c_4 x^4 \\in \\mathbb{P}_4 \\;\\checkmark',
          },
          {
            id: 'ws9_p6_b',
            label: 'Liður (b) · Hnitavigrar',
            question:
              'Finnið hnitavigrana $[f]_{\\mathcal{E}}$ og $[f\']_{\\mathcal{E}}$ fyrir $f(x) = 3x^4 - 2x^3 + 5x - 7$ í vaxandi grunni $\\mathcal{E} = \\{1, x, x^2, x^3, x^4\\}$.',
            selfCheck: {
              kind: 'text',
              prompt: 'Tékka hnitavigurinn $[f]_{\\mathcal{E}}$ (í röðinni $1, x, x^2, x^3, x^4$):',
              placeholder: 'Sláðu inn 5 hnit, t.d. (c₀, c₁, c₂, c₃, c₄)',
              validate: (raw: string) => {
                const parsed = parseScalarList(raw);
                if (!parsed) {
                  return {
                    ok: false,
                    feedback:
                      'Sláðu inn 5 tölur aðskildar með kommu, t.d. (c₀, c₁, c₂, c₃, c₄).',
                  };
                }
                if (parsed.length === 4) {
                  return {
                    ok: false,
                    feedback:
                      'Vantar $x^2$-liðinn! Þótt $x^2$ sjáist ekki er stuðullinn $0$, og $\\mathbb{P}_4$ hefur $5$ hnit.',
                  };
                }
                if (parsed.length !== 5) {
                  return {
                    ok: false,
                    feedback: `Bjóst við 5 hnitum (fyrir $1, x, x^2, x^3, x^4$), en fékk ${parsed.length}.`,
                  };
                }
                const reversed = [3, -2, 0, 5, -7];
                if (reversed.every((v, i) => Math.abs(v - parsed[i]) <= 0.05)) {
                  return {
                    ok: false,
                    feedback:
                      'Passaðu röðina! Grunnurinn $\\mathcal{E} = \\{1, x, x^2, x^3, x^4\\}$ byrjar á fastaliðnum $-7$ og endar á $x^4$-stuðlinum $3$.',
                  };
                }
                const expected = [-7, 5, 0, -2, 3];
                return expected.every((v, i) => Math.abs(v - parsed[i]) <= 0.05)
                  ? {
                      ok: true,
                      feedback:
                        '✓ Rétt! $[f]_{\\mathcal{E}} = (-7, 5, 0, -2, 3)^T$. Reiknaðu einnig $[f\']_{\\mathcal{E}} = (5, 0, -6, 12, 0)^T$ á blaði!',
                    }
                  : {
                      ok: false,
                      feedback:
                        'Ekki alveg — lestu stuðlana af $f(x) = -7 + 5x + 0x^2 - 2x^3 + 3x^4$ í vaxandi veldisröð.',
                    };
              },
            },
            hints: {
              idea: 'Skrifaðu $f(x)$ í *vaxandi* veldum af $x$ (og mundu eftir $0\\cdot x^2$) til að para við $\\{1, x, x^2, x^3, x^4\\}$.',
              setup:
                '$f(x) = (-7)\\cdot 1 + (5)\\cdot x + (0)\\cdot x^2 + (-2)\\cdot x^3 + (3)\\cdot x^4$ og $f\'(x) = 5 + 0x - 6x^2 + 12x^3 + 0x^4$.',
              checkpoint:
                'Millitékk: Þriðja hnitið í $[f]_{\\mathcal{E}}$ er $0$ og fimmta hnitið í $[f\']_{\\mathcal{E}}$ er $0$.',
            },
            solutionSteps: [
              'Skrifum $f(x) = -7\\cdot 1 + 5x + 0x^2 - 2x^3 + 3x^4 \\implies [f]_{\\mathcal{E}} = (-7,\\; 5,\\; 0,\\; -2,\\; 3)^T$.',
              'Deildum: $f\'(x) = 12x^3 - 6x^2 + 5 = 5\\cdot 1 + 0x - 6x^2 + 12x^3 + 0x^4 \\implies [f\']_{\\mathcal{E}} = (5,\\; 0,\\; -6,\\; 12,\\; 0)^T$.',
            ],
            solutionTex:
              '[f]_{\\mathcal{E}} = \\begin{bmatrix} -7 \\\\ 5 \\\\ 0 \\\\ -2 \\\\ 3 \\end{bmatrix}, \\qquad [f\']_{\\mathcal{E}} = \\begin{bmatrix} 5 \\\\ 0 \\\\ -6 \\\\ 12 \\\\ 0 \\end{bmatrix}',
            verificationTex:
              '5 + 0x - 6x^2 + 12x^3 = \\frac{d}{dx}(3x^4 - 2x^3 + 5x - 7) \\;\\checkmark',
          },
          {
            id: 'ws9_p6_c',
            label: 'Liður (c)–(d) · Fylki D',
            question:
              'Hvað eru $D(1), D(x), D(x^2), D(x^3), D(x^4)$ og hvert er $5 \\times 5$ fylkið $[D]_{\\mathcal{E}}$ m.t.t. $\\mathcal{E} = \\{1, x, x^2, x^3, x^4\\}$?',
            selfCheck: {
              kind: 'choice',
              prompt: 'Veldu rétta $5 \\times 5$ fylkið [D]_E:',
              options: [
                '$\\begin{bmatrix} 0 & 1 & 0 & 0 & 0 \\\\ 0 & 0 & 2 & 0 & 0 \\\\ 0 & 0 & 0 & 3 & 0 \\\\ 0 & 0 & 0 & 0 & 4 \\\\ 0 & 0 & 0 & 0 & 0 \\end{bmatrix}$',
                '$\\begin{bmatrix} 0 & 0 & 0 & 0 & 0 \\\\ 1 & 0 & 0 & 0 & 0 \\\\ 0 & 2 & 0 & 0 & 0 \\\\ 0 & 0 & 3 & 0 & 0 \\\\ 0 & 0 & 0 & 4 & 0 \\end{bmatrix}$',
                '$\\begin{bmatrix} 0 & 0 & 0 & 0 & 0 \\\\ 0 & 1 & 0 & 0 & 0 \\\\ 0 & 0 & 2 & 0 & 0 \\\\ 0 & 0 & 0 & 3 & 0 \\\\ 0 & 0 & 0 & 0 & 4 \\end{bmatrix}$',
                '$\\begin{bmatrix} 1 & 0 & 0 & 0 & 0 \\\\ 0 & 2 & 0 & 0 & 0 \\\\ 0 & 0 & 3 & 0 & 0 \\\\ 0 & 0 & 0 & 4 & 0 \\\\ 0 & 0 & 0 & 0 & 0 \\end{bmatrix}$',
              ],
              correctIndex: 0,
              successMsg:
                '✓ Rétt! Tölurnar $1, 2, 3, 4$ sitja á **yfir-hornalínunni** (superdiagonal) því $D(x^k) = k x^{k-1}$ lækkar stigið um einn!',
              errorFeedback:
                'Ekki alveg — reiknaðu $j$-ta dálkinn $[D(x^{j-1})]_{\\mathcal{E}}$: t.d. $D(1) = 0$ fer í 1. dálk, og $D(x) = 1 = (1,0,0,0,0)^T$ fer í 2. dálk!',
            },
            hints: {
              idea: '(Liður c) Einingarmargliðurnar í $\\mathcal{E}$ eru einfaldlega $1, x, x^2, x^3, x^4$ sem hafa staðalhnitavigrana $\\mathbf{e}_1, \\dots, \\mathbf{e}_5$.',
              setup:
                'Settu $[D(1)]_{\\mathcal{E}}, [D(x)]_{\\mathcal{E}}, [D(x^2)]_{\\mathcal{E}}, [D(x^3)]_{\\mathcal{E}}, [D(x^4)]_{\\mathcal{E}}$ sem dálka $1$ til $5$.',
              checkpoint:
                'Millitékk: $[D]_{\\mathcal{E}}[f]_{\\mathcal{E}}$ á að gefa $[f\']_{\\mathcal{E}} = (5, 0, -6, 12, 0)^T$!',
            },
            solutionSteps: [
              'Áhrif á grunnvigrana (einingarmargliðurnar): $D(1) = 0$, $D(x) = 1$, $D(x^2) = 2x$, $D(x^3) = 3x^2$, $D(x^4) = 4x^3$.',
              'Sem hnitavigrar eru þetta $\\mathbf{0},\\; \\mathbf{e}_1,\\; 2\\mathbf{e}_2,\\; 3\\mathbf{e}_3,\\; 4\\mathbf{e}_4$, svo $1,2,3,4$ lenda rétt fyrir ofan aðalhornalínuna.',
            ],
            solutionTex:
              '[D]_{\\mathcal{E}} = \\begin{bmatrix} 0 & 1 & 0 & 0 & 0 \\\\ 0 & 0 & 2 & 0 & 0 \\\\ 0 & 0 & 0 & 3 & 0 \\\\ 0 & 0 & 0 & 0 & 4 \\\\ 0 & 0 & 0 & 0 & 0 \\end{bmatrix}',
            verificationTex:
              '[D]_{\\mathcal{E}}\\begin{bmatrix}-7\\\\5\\\\0\\\\-2\\\\3\\end{bmatrix} = \\begin{bmatrix} 5 \\\\ 0 \\\\ -6 \\\\ 12 \\\\ 0 \\end{bmatrix} = [f\']_{\\mathcal{E}} \\;\\checkmark',
          },
          {
            id: 'ws9_p6_d',
            label: 'Liður (e) · Víddir D',
            question: 'Finnið myndvídd ($\\text{rank } D$) og núllvídd ($\\text{nullity } D$) afleiðuvörpunarinnar.',
            selfCheck: {
              kind: 'text',
              prompt: 'Tékka $\\text{rank } D$ og $\\text{nullity } D$ í réttri röð:',
              placeholder: 'Sláðu inn tvær tölur, t.d. r, k',
              validate: expectOrderedScalars(
                [4, 1],
                0.05,
                '✓ Hárrétt! Myndmengið er $\\mathbb{P}_3$ (vídd $4$) og kjarninn er fastamargliðurnar $\\text{Span}\\{1\\}$ (vídd $1$): $4 + 1 = 5$.',
                'Ekki alveg — skoðaðu hversu margar línur í $[D]_{\\mathcal{E}}$ hafa forystuás og hverjar eru margliðurnar með $f\'(x) = 0$.'
              ),
            },
            hints: {
              idea: 'Hvaða margliður hafa afleiðu $0$? Aðeins fastamargliður! Og hvaða stigs margliður fást með því að deilda $\\mathbb{P}_4$?',
              setup:
                'Teldu forystulínurnar í $[D]_{\\mathcal{E}}$ (það eru línur $1$ til $4$) og berðu saman við $n = \\dim \\mathbb{P}_4 = 5$.',
              checkpoint: 'Millitékk: Víddarsetningin krefst þess að $\\text{rank } D + \\text{nullity } D = 5$.',
            },
            solutionSteps: [
              'Fylkið $[D]_{\\mathcal{E}}$ hefur $4$ ónúll forystulínur, svo $\\text{rank } D = 4$ (myndmengið er $\\mathbb{P}_3$).',
              '$D(f) = 0 \\iff f(x) = c$, svo $\\ker D = \\text{Span}\\{1\\}$ og $\\text{nullity } D = 1$.',
            ],
            solutionTex:
              '\\text{Im } D = \\mathbb{P}_3 \\;(\\text{rank } D = 4), \\qquad \\ker D = \\text{Span}\\{1\\} \\;(\\text{nullity } D = 1)',
            verificationTex: '4 + 1 = 5 = \\dim \\mathbb{P}_4 \\;\\checkmark',
          },
          {
            id: 'ws9_p6_e',
            label: 'Liður (f) · Stofnfall',
            question:
              'Hvers vegna er **ekki** hægt að skilgreina andhverfa línulega vörpun $I: \\mathbb{P}_4 \\to \\mathbb{P}_4$ fyrir stofnfall (heildun)?',
            selfCheck: {
              kind: 'choice',
              prompt: 'Veldu bestu stærðfræðilegu útskýringuna:',
              options: [
                'Tvær ástæður: (1) stofnfall er ekki ótvírætt vegna $+C$ (ef $C\\neq 0$ er $I(0)\\neq 0$), og (2) $\\int x^4\\,dx = \\frac{1}{5}x^5 \\notin \\mathbb{P}_4$ fer út úr rúminu',
                'Því heildun margliða brýtur línuleikaregluna $\\int (f + g) = \\int f + \\int g$',
                'Því aðeins er hægt að heilda margliður með heiltölustuðlum',
                'Því fylkið $[D]_{\\mathcal{E}}$ hefur $\\det = 1$, svo $D$ á sér andhverfu',
              ],
              correctIndex: 0,
              successMsg:
                '✓ Fullkomið svar! Bæði er $\\ker D \\neq \\{\\mathbf{0}\\}$ (svo $D$ er ekki eintæk og stofnfallið er aðeins ákvarðað upp að $+C$), og heildun $x^4$ lendir í $\\mathbb{P}_5 \\setminus \\mathbb{P}_4$!',
              errorFeedback:
                'Hugsaðu um bæði algebrulega eiginleikann ($\\det D = 0$ / óákveðinn fasti $+C$) og hvað gerist við $\\int x^4\\,dx$!',
            },
            hints: {
              idea: 'Athugaðu í fyrsta lagi hvort $D$ geti verið andhverfanleg ($\\det [D]_{\\mathcal{E}}$?), og í öðru lagi hvert stofnfall $x^4$ fer.',
              setup:
                'Prófaðu: (1) Ef $I$ á að uppfylla $D(I(f))=f$, má velja $+C$ frjálst — en línuleg vörpun verður að senda $0$ í $0$ og vera ótvírætt ákvörðuð! (2) Hvert er stig $\\int x^4\\,dx$?',
              checkpoint:
                'Millitékk: Ef þú takmarkar heildun með $I(f)(0) = 0$ (enginn fasti $C$), þá virkar vörpunin samt aðeins frá $\\mathbb{P}_4$ yfir í $\\mathbb{P}_5$, ekki í $\\mathbb{P}_4$!',
            },
            solutionSteps: [
              '1) Óákveðið stofnfall inniheldur frjálsan fasta $+C$, svo það gefur ekki ótvírætt ákvarðaða vörpun (eða jafngilt: $\\text{nullity } D = 1 > 0 \\implies D$ er ekki eintæk/andhverfanleg).',
              '2) Jafnvel þótt við festum $C = 0$ (t.d. $\\int_0^x f(t)\\,dt$) þá er $\\int_0^x t^4\\,dt = \\frac{1}{5}x^5$, sem er af stigi $5$ og liggur því **ekki** í $\\mathbb{P}_4$!',
            ],
            solutionTex:
              '\\ker D \\neq \\{0\\}\\;(\\text{ekki andhverfanleg}) \\quad \\text{og} \\quad \\int x^4\\,dx = \\tfrac{1}{5}x^5 \\notin \\mathbb{P}_4',
            verificationTex:
              '\\det([D]_{\\mathcal{E}}) = 0 \\;(\\text{ekki andhverfanlegt}), \\qquad \\deg\\!\\left(\\tfrac{1}{5}x^5\\right) = 5 > 4 \\;\\checkmark',
          },
        ],
      },
    ],
  },

  // ==========================================
  // VINNUSTOFA 10
  // ==========================================
  {
    id: 'ws10',
    number: 10,
    title: 'Vinnustofa 10',
    shortTitle: 'Vinnustofa 10',
    subtitle: 'Eigingildi & Upprifjun fyrir próf',
    description:
      'Gagnvirk leiðsögn við öll 8 dæmin í Vinnustofu 10: rúmfræði eigingilda, $3\\times 3$ kennimargliður og hornalínugering, ákveður & regla Cramers, vigurrúms- og hlutrúmsgildrur, Víddarsetningin og hnitaskiptafylki.',
    problems: [
      // ------------------------------------------
      // WS10 — Dæmi 1
      // ------------------------------------------
      {
        id: 'ws10_p1',
        number: 1,
        pillLabel: 'Dæmi 1',
        title: 'Rúmfræði hornalínufylkis',
        sourceTag: 'Vinnustofa 10 · Dæmi 1',
        statement:
          'Skoðum fylkið $A = \\begin{bmatrix} 2 & 0 \\\\ 0 & -1 \\end{bmatrix}$. Finnið eigingildi og eiginvigra $A$, lýsið rúmfræðilegum áhrifum $A$ á punkt $(x,y)$ í sléttunni, og útskýrið hvernig formerki eigingildanna birtast rúmfræðilega.',
        statementTex: ['A = \\begin{bmatrix} 2 & 0 \\\\ 0 & -1 \\end{bmatrix}'],
        visualId: 'ws10_p1',
        visualTitle: 'Dragðu punktinn $\\mathbf{p} = (x, y)$ og sjáðu myndina $A\\mathbf{p}$',
        visualCaption:
          'Dragðu $\\mathbf{p}$ og færðu sleðann $t$ til að sjá hvernig einingarferningurinn og vigrarnir teygjast lárétt og speglast lóðrétt.',
        subParts: [
          {
            id: 'ws10_p1_a',
            label: 'Liður (a) · Eigingildi & vigrar',
            question: 'Finnið eigingildi og eiginvigra hornalínufylkisins $A$.',
            selfCheck: {
              kind: 'text',
              prompt: 'Tékka eigingildin tvö:',
              placeholder: 'Sláðu inn eigingildi, t.d. a, b',
              validate: expectUnorderedScalars(
                [2, -1],
                0.05,
                '✓ Rétt! Eigingildin eru $2$ (eiginvigur $\\mathbf{e}_1 = (1,0)^T$) og $-1$ (eiginvigur $\\mathbf{e}_2 = (0,1)^T$).',
                'Ekki alveg — eigingildi hornalínufylkis standa beint á aðalhornalínunni!'
              ),
            },
            hints: {
              idea: 'Fyrir hornalínufylki eru stökin á hornalínunni sjálf eigingildin og staðalgrunnvigrarnir $\\mathbf{e}_1, \\mathbf{e}_2$ eru eiginvigrarnir.',
              setup:
                'Athugaðu $A\\mathbf{e}_1 = \\begin{bmatrix}2\\\\0\\end{bmatrix} = 2\\mathbf{e}_1$ og $A\\mathbf{e}_2 = \\begin{bmatrix}0\\\\-1\\end{bmatrix} = -1\\mathbf{e}_2$.',
              checkpoint: 'Millitékk: $\\det(A - \\lambda I) = (2 - \\lambda)(-1 - \\lambda) = 0$.',
            },
            solutionSteps: [
              'Þar sem $A$ er hornalínufylki lesum við beint eigingildin $\\lambda_1 = 2$ og $\\lambda_2 = -1$.',
              'Eiginvigrar: $\\mathbf{v}_1 = (1, 0)^T$ (eða $c\\mathbf{e}_1$) fyrir $\\lambda_1 = 2$, og $\\mathbf{v}_2 = (0, 1)^T$ (eða $c\\mathbf{e}_2$) fyrir $\\lambda_2 = -1$.',
            ],
            solutionTex:
              '\\lambda_1 = 2,\\; \\mathbf{v}_1 = \\begin{bmatrix} 1 \\\\ 0 \\end{bmatrix}, \\qquad \\lambda_2 = -1,\\; \\mathbf{v}_2 = \\begin{bmatrix} 0 \\\\ 1 \\end{bmatrix}',
            verificationTex:
              'A\\mathbf{e}_1 = 2\\mathbf{e}_1 \\;\\checkmark, \\qquad A\\mathbf{e}_2 = -\\mathbf{e}_2 \\;\\checkmark',
          },
          {
            id: 'ws10_p1_b',
            label: 'Liður (b) · Rúmfræðileg áhrif',
            question:
              'Hver eru rúmfræðileg áhrif $A$ á $(x,y)$ og hvernig birtast formerki eigingildanna rúmfræðilega?',
            selfCheck: {
              kind: 'choice',
              prompt: 'Veldu réttu rúmfræðilegu lýsinguna:',
              options: [
                '$(x,y) \\mapsto (2x, -y)$: tvöföld teygja í sömu stefnu eftir $x$-ás ($\\lambda_1 > 0$) og speglun um $x$-ás ($\\lambda_2 < 0$)',
                '$(x,y) \\mapsto (-x, 2y)$: speglun um $y$-ás og teygja eftir $y$-ás',
                '$(x,y) \\mapsto (2x, y)$: jafnstærðarteygja í allar áttir',
                'Snúningur um $90^\\circ$ rangsælis vegna þess að eigingildin eru ólík',
              ],
              correctIndex: 0,
              successMsg:
                '✓ Rétt! Jákvætt eigingildi ($+2$) teygir í *sömu* stefnu án stefnubreytingar, en neikvætt eigingildi ($-1$) snýr stefnunni við (speglun um $x$-ás).',
              errorFeedback:
                'Reiknaðu $A\\begin{bmatrix} x \\\\ y \\end{bmatrix}$ og fylgstu með hvað gerist við $x$-hnitið og $y$-hnitið hvort í sínu lagi.',
            },
            hints: {
              idea: 'Hvað gerir margföldun við $+2$ á $x$-hnit og margföldun við $-1$ á $y$-hnit?',
              setup:
                '$A\\begin{bmatrix} x \\\\ y \\end{bmatrix} = \\begin{bmatrix} 2x \\\\ -y \\end{bmatrix}$. Þegar $y$ breytist í $-y$ speglast punktur um $x$-ásinn.',
              checkpoint:
                'Millitékk: $\\det A = -2 < 0$ staðfestir að vörpunin snúi stefnumörkun sléttunnar við (speglun) og tvöfaldi flatarmál.',
            },
            solutionSteps: [
              'Vörpunin sendir $(x, y) \\mapsto (2x, -y)$: hún tvöfaldar $x$-hnitið og speglar $y$-hnitinu um $x$-ásinn.',
              'Jákvætt eigingildi ($\\lambda_1 = 2 > 0$) þýðir teygja í *óbreytta stefnu* ($\\mathbf{e}_1$-ás), en neikvætt eigingildi ($\\lambda_2 = -1 < 0$) þýðir *stefnuviðsnúningur* (speglun eftir $\\mathbf{e}_2$-ás).',
            ],
            solutionTex:
              'A\\begin{bmatrix} x \\\\ y \\end{bmatrix} = \\begin{bmatrix} 2x \\\\ -y \\end{bmatrix}, \\qquad \\det A = (2)(-1) = -2',
            verificationTex:
              '\\text{Flatarmál einingarfernings} = 1 \\longmapsto |\\det A| = 2, \\;(\\text{með speglun}) \\;\\checkmark',
          },
        ],
      },

      // ------------------------------------------
      // WS10 — Dæmi 2
      // ------------------------------------------
      {
        id: 'ws10_p2',
        number: 2,
        pillLabel: 'Dæmi 2',
        title: 'Hugtakaspurningar um eigingildi & eiginvigra',
        sourceTag: 'Vinnustofa 10 · Dæmi 2',
        statement:
          'Svarið tveimur lykilspurningum um samband eigingilda og eiginvigra og rökstyðjið svarið nákvæmlega.',
        statementTex: ['A\\mathbf{v} = \\lambda\\mathbf{v}, \\qquad \\mathbf{v} \\neq \\mathbf{0}'],
        visualId: 'ws10_p2',
        visualTitle: 'Margir eiginvigrar vs. einstök mynd $A\\mathbf{v}$',
        visualCaption:
          'Skiptu milli tilfellanna tveggja til að sjá hvers vegna eiginrúm getur verið heil slétta en stakur vigur $\\mathbf{v} \\neq \\mathbf{0}$ á bara eitt eigingildi.',
        subParts: [
          {
            id: 'ws10_p2_a',
            label: 'Liður (a) · Margir eiginvigrar',
            question: 'Geta tveir ólíkir eiginvigrar fylkis $A$ haft **sama eigingildið** $\\lambda$?',
            selfCheck: {
              kind: 'choice',
              prompt: 'Veldu rétta svarið og rökstuðninginn:',
              options: [
                'Já — t.d. bæði $c\\mathbf{v}$ ($c\\neq 0,1$) og línulega óháðir vigrar eins og í einingafylkinu $I_2$ ($\\lambda=1$)',
                'Nei — hvert eigingildi á sér nákvæmlega einn eiginvigur',
                'Já, en aðeins ef fylkið hefur tvinntölueigingildi',
                'Nei, vegna þess að eiginrúm er alltaf $1$-vítt',
              ],
              correctIndex: 0,
              successMsg:
                '✓ Rétt! Eiginrúmið $E(\\lambda) = \\text{Nul}(A - \\lambda I)$ er heilt hlutrúm — jafnvel á einni eiginlínu eru óendanlega margir eiginvigrar $c\\mathbf{v}$, og $I_2$ hefur alla $\\mathbb{R}^2 \\setminus \\{\\mathbf{0}\\}$ fyrir $\\lambda = 1$!',
              errorFeedback:
                'Prófaðu hvað gerist við $A(2\\mathbf{v})$ ef $A\\mathbf{v} = \\lambda\\mathbf{v}$, eða skoðaðu einingafylkið $I_2$!',
            },
            hints: {
              idea: 'Hugsaðu í fyrsta lagi um sköluð margfeldi $2\\mathbf{v}$ og í öðru lagi um einingafylkið $I_2$.',
              setup:
                'Ef $A\\mathbf{v} = \\lambda\\mathbf{v}$, þá er $A(c\\mathbf{v}) = c(A\\mathbf{v}) = \\lambda(c\\mathbf{v})$. Og fyrir $I_2$ gildir $I_2\\mathbf{x} = 1\\cdot\\mathbf{x}$ fyrir *alla* vigra $\\mathbf{x} \\neq \\mathbf{0}$!',
              checkpoint: 'Millitékk: Eiginrúmið $E(\\lambda)$ getur jafnvel haft vídd $\\ge 2$.',
            },
            solutionSteps: [
              '**Já.** Fyrir sérhvert $c \\neq 0$ er $c\\mathbf{v}$ einnig eiginvigur með sama eigingildi $\\lambda$.',
              'Þar að auki geta jafnvel línulega óháðir eiginvigrar deilt sama eigingildi: t.d. fyrir $I_2$ eru bæði $\\mathbf{e}_1$ og $\\mathbf{e}_2$ eiginvigrar með $\\lambda = 1$.',
            ],
            solutionTex:
              'I_2\\mathbf{e}_1 = 1\\cdot\\mathbf{e}_1, \\quad I_2\\mathbf{e}_2 = 1\\cdot\\mathbf{e}_2 \\quad (\\mathbf{e}_1 \\neq \\mathbf{e}_2,\\; \\text{sama } \\lambda = 1)',
            verificationTex: 'E(\\lambda) = \\text{Nul}(A - \\lambda I) \\text{ er hlutrúm} \\;\\checkmark',
          },
          {
            id: 'ws10_p2_b',
            label: 'Liður (b) · Sami eiginvigurinn',
            question: 'Getur **sami eiginvigurinn** $\\mathbf{v} \\neq \\mathbf{0}$ haft tvö **ólík eigingildi** $\\lambda_1$ og $\\lambda_2$?',
            selfCheck: {
              kind: 'choice',
              prompt: 'Veldu rétta svarið og sönnunina:',
              options: [
                'Nei — ef $A\\mathbf{v} = \\lambda_1\\mathbf{v}$ og $A\\mathbf{v} = \\lambda_2\\mathbf{v}$, þá er $(\\lambda_1 - \\lambda_2)\\mathbf{v} = \\mathbf{0}$ sem krefst $\\lambda_1 = \\lambda_2$ því $\\mathbf{v} \\neq \\mathbf{0}$',
                'Já, ef algebruleg margfeldni eigingildisins er stærri en $1$',
                'Já, fyrir núllfylkið $O$ getur sami eiginvigur haft hvaða eigingildi sem er',
                'Já, ef $A$ er $3 \\times 3$ en ekki $2 \\times 2$',
              ],
              correctIndex: 0,
              successMsg:
                '✓ Fullkomin sönnun! Skilyrðið $\\mathbf{v} \\neq \\mathbf{0}$ í skilgreiningu eiginvigurs kemur einmitt í veg fyrir að einn vigur geti haft fleiri en eitt eigingildi.',
              errorFeedback:
                'Dragðu jöfnurnar $A\\mathbf{v} = \\lambda_1\\mathbf{v}$ og $A\\mathbf{v} = \\lambda_2\\mathbf{v}$ frá hvor annarri!',
            },
            hints: {
              idea: 'Gerðu ráð fyrir að bæði $A\\mathbf{v} = \\lambda_1\\mathbf{v}$ og $A\\mathbf{v} = \\lambda_2\\mathbf{v}$ gildi og notaðu að $\\mathbf{v} \\neq \\mathbf{0}$.',
              setup:
                'Af $A\\mathbf{v} = \\lambda_1\\mathbf{v} = \\lambda_2\\mathbf{v}$ fæst $(\\lambda_1 - \\lambda_2)\\mathbf{v} = \\mathbf{0}$.',
              checkpoint:
                'Millitékk: Ef $k\\mathbf{v} = \\mathbf{0}$ og $\\mathbf{v} \\neq \\mathbf{0}$, verður talan $k$ að vera $0$.',
            },
            solutionSteps: [
              '**Nei.** Ef $A\\mathbf{v} = \\lambda_1\\mathbf{v}$ og $A\\mathbf{v} = \\lambda_2\\mathbf{v}$, þá er $(\\lambda_1 - \\lambda_2)\\mathbf{v} = A\\mathbf{v} - A\\mathbf{v} = \\mathbf{0}$.',
              'Þar sem eiginvigur er samkvæmt skilgreiningu **ónúll** ($\\mathbf{v} \\neq \\mathbf{0}$), hlýtur $\\lambda_1 - \\lambda_2 = 0$, þ.e. $\\lambda_1 = \\lambda_2$.',
            ],
            solutionTex:
              '(\\lambda_1 - \\lambda_2)\\mathbf{v} = \\mathbf{0},\\; \\mathbf{v} \\neq \\mathbf{0} \\implies \\lambda_1 = \\lambda_2',
            verificationTex:
              'E(\\lambda_1) \\cap E(\\lambda_2) = \\{\\mathbf{0}\\} \\text{ ef } \\lambda_1 \\neq \\lambda_2 \\;\\checkmark',
          },
        ],
      },

      // ------------------------------------------
      // WS10 — Dæmi 3
      // ------------------------------------------
      {
        id: 'ws10_p3',
        number: 3,
        pillLabel: 'Dæmi 3',
        title: '$3\\times 3$ kennimargliða, andhverfanleiki & hornalínugering',
        sourceTag: 'Vinnustofa 10 · Dæmi 3',
        statement:
          'Látum $A = \\begin{bmatrix} 1 & 0 & 0 \\\\ 5 & 4 & 3 \\\\ 1 & 1 & 2 \\end{bmatrix}$. Finnið kennimargliðuna, eigingildi og margfeldni þeirra. Er $A$ andhverfanlegt? Er $A$ hornalínugeranlegt?',
        statementTex: ['A = \\begin{bmatrix} 1 & 0 & 0 \\\\ 5 & 4 & 3 \\\\ 1 & 1 & 2 \\end{bmatrix}'],
        visualId: 'ws10_p3',
        visualTitle: 'Eiginlínur $A$ í $\\mathbb{R}^3$ (hvar vantar 3. eiginvigurinn?)',
        visualCaption:
          'Snúðu 3D sviðinu! Þegar þú klárar lið (c) birtast eiginlínurnar í $\\mathbb{R}^3$ og þú sérð hvers vegna þær ná ekki að spanna $\\mathbb{R}^3$.',
        subParts: [
          {
            id: 'ws10_p3_a',
            label: 'Liður (a) · Kennimargliða & eigingildi',
            question:
              'Reiknið kennimargliðuna $\\det(A - \\lambda I)$ með því að þróa eftir fyrstu línu, og finnið eigingildin (ásamt algebrulegri margfeldni).',
            selfCheck: {
              kind: 'text',
              prompt: 'Tékka ólíku eigingildin (t.d. a, b):',
              placeholder: 'Sláðu inn eigingildi, t.d. a, b',
              validate: (raw: string) => {
                const parsed = parseScalarList(raw);
                if (!parsed) {
                  return {
                    ok: false,
                    feedback: 'Sláðu inn eigingildin aðskilin með kommu, t.d. a, b.',
                  };
                }
                const s = [...parsed].sort((x, y) => x - y);
                const okDistinct =
                  s.length === 2 && Math.abs(s[0] - 1) <= 0.05 && Math.abs(s[1] - 5) <= 0.05;
                const okWithMult =
                  s.length === 3 &&
                  Math.abs(s[0] - 1) <= 0.05 &&
                  Math.abs(s[1] - 1) <= 0.05 &&
                  Math.abs(s[2] - 5) <= 0.05;
                return okDistinct || okWithMult
                  ? {
                      ok: true,
                      feedback:
                        '✓ Hárrétt! Kennimargliðan er $-(\\lambda - 1)^2(\\lambda - 5)$, svo eigingildin eru $\\lambda = 1$ (algebr. margfeldni $2$) og $\\lambda = 5$ (algebr. margfeldni $1$).',
                    }
                  : {
                      ok: false,
                      feedback:
                        'Ekki alveg — þróaðu $\\det(A - \\lambda I)$ eftir 1. línu: $(1 - \\lambda)\\det\\begin{bmatrix}4-\\lambda & 3\\\\ 1 & 2-\\lambda\\end{bmatrix}$.',
                    };
              },
            },
            hints: {
              idea: 'Fyrsta lína í $A - \\lambda I$ er $[1-\\lambda \\;\\; 0 \\;\\; 0]$, svo þróun eftir fyrstu línu sparar mikla vinnu!',
              setup:
                '$\\det(A - \\lambda I) = (1 - \\lambda)\\big((4 - \\lambda)(2 - \\lambda) - 3\\big)$. Margfaldaðu innri svigann út og þáttaðu!',
              checkpoint:
                'Millitékk: $(4 - \\lambda)(2 - \\lambda) - 3 = \\lambda^2 - 6\\lambda + 5 = (\\lambda - 1)(\\lambda - 5)$.',
            },
            solutionSteps: [
              'Þróum eftir 1. línu: $\\det(A - \\lambda I) = (1 - \\lambda)(\\lambda^2 - 6\\lambda + 5) = -(\\lambda - 1)^2(\\lambda - 5)$.',
              'Eigingildin eru $\\lambda_1 = 1$ með algebrulegri margfeldni $2$, og $\\lambda_2 = 5$ með algebrulegri margfeldni $1$.',
            ],
            solutionTex:
              'p(\\lambda) = -(\\lambda - 1)^2(\\lambda - 5), \\qquad \\lambda = 1 \\;(\\text{margf. } 2),\\;\\lambda = 5 \\;(\\text{margf. } 1)',
            verificationTex:
              '1 + 1 + 5 = 7 = 1 + 4 + 2 = \\text{tr}(A) \\;\\checkmark, \\qquad 1^2 \\cdot 5 = 5 = \\det A \\;\\checkmark',
          },
          {
            id: 'ws10_p3_b',
            label: 'Liður (b) · Andhverfanleiki',
            question: 'Er fylkið $A$ andhverfanlegt?',
            selfCheck: {
              kind: 'choice',
              prompt: 'Er A andhverfanlegt?',
              options: [
                'Já, því $\\lambda = 0$ er ekki eigingildi ($\\det A = 1^2 \\cdot 5 = 5 \\neq 0$)',
                'Nei, því $\\lambda = 1$ er tvöfalt eigingildi',
                'Nei, því fyrsta línan hefur bara eitt ónúll stak',
                'Já, en aðeins yfir tvinntölunum, ekki rauntölum',
              ],
              correctIndex: 0,
              successMsg:
                '✓ Rétt! Fylki er andhverfanlegt þá og því aðeins að $0$ sé *ekki* eigingildi þess ($\\det A = 5 \\neq 0$).',
              errorFeedback:
                'Athugaðu hvort $\\lambda = 0$ sé rót kennimargliðunnar $p(\\lambda) = -(\\lambda - 1)^2(\\lambda - 5)$!',
            },
            hints: {
              idea: 'Samkvæmt Löngu setningunni (Setning 7.5/14.6) er $A$ andhverfanlegt $\\iff \\det A \\neq 0 \\iff 0$ er ekki eigingildi $A$.',
              setup: 'Reiknaðu $\\det A = \\lambda_1 \\lambda_2 \\lambda_3$ (eða beint $1 \\cdot (4\\cdot 2 - 3\\cdot 1)$).',
              checkpoint: 'Millitékk: $\\det A = 5 \\neq 0$.',
            },
            solutionSteps: [
              'Margfeldi eigingildanna er $\\det A = 1 \\cdot 1 \\cdot 5 = 5 \\neq 0$ (einnig sést strax að $\\lambda = 0$ er ekki eigingildi).',
              'Þar með er $A$ **andhverfanlegt**.',
            ],
            solutionTex: '\\det A = 1 \\cdot (8 - 3) = 5 \\neq 0 \\implies A\\text{ er andhverfanlegt}',
            verificationTex: '0 \\notin \\{1, 5\\} \\iff \\text{Nul } A = \\{\\mathbf{0}\\} \\;\\checkmark',
          },
          {
            id: 'ws10_p3_c',
            label: 'Liður (c) · Hornalínugering',
            question:
              'Er $A$ **hornalínugeranlegt**? (Reiknaðu vídd eiginrúmsins $E(1) = \\text{Nul}(A - I)$ til að ákvarða svarið.)',
            selfCheck: {
              kind: 'choice',
              prompt: 'Er A hornalínugeranlegt?',
              options: [
                'Nei, því $\\dim E(1) = \\text{nullity}(A - I) = 1 < 2$ (rúmfræðileg margfeldni er minni en algebruleg)',
                'Já, því $\\dim E(1) = 2$ og $\\dim E(5) = 1$, svo eiginvigrarnir eru $3$',
                'Já, vegna þess að $A$ er andhverfanlegt ($\\det A \\neq 0$)',
                'Nei, vegna þess að $A$ hefur tvinneigingildi',
              ],
              correctIndex: 0,
              successMsg:
                '✓ Hárrétt! $A - I = \\begin{bmatrix}0 & 0 & 0\\\\ 5 & 3 & 3\\\\ 1 & 1 & 1\\end{bmatrix}$ hefur $\\text{rank} = 2$, svo $\\dim E(1) = 3 - 2 = 1 < 2$. Það vantar einn línulega óháðan eiginvigur!',
              errorFeedback:
                'Búðu til fylkið $A - I$ og finndu $\\text{nullity}(A - I)$! Til að $A$ sé hornalínugeranlegt þarf $\\dim E(1) = 2$.',
            },
            hints: {
              idea: 'Þegar eigingildi hefur algebrulega margfeldni $2$ þarf eiginrúm þess að hafa vídd $2$ til að nægir eiginvigrar fáist til að mynda grunn í $\\mathbb{R}^3$.',
              setup:
                'Settu upp $A - I = \\begin{bmatrix} 0 & 0 & 0 \\\\ 5 & 3 & 3 \\\\ 1 & 1 & 1 \\end{bmatrix}$ og teldu forystuása (rank) til að finna $\\dim E(1) = 3 - \\text{rank}(A - I)$.',
              checkpoint:
                'Millitékk: Lína $2$ og lína $3$ eru línulega óháðar ($(5,3,3)$ er ekki margfeldi af $(1,1,1)$), svo $\\text{rank}(A - I) = 2$!',
            },
            solutionSteps: [
              'Reiknum $E(1) = \\text{Nul}(A - I)$: $A - I = \\begin{bmatrix}0 & 0 & 0\\\\ 5 & 3 & 3\\\\ 1 & 1 & 1\\end{bmatrix} \\sim \\begin{bmatrix}1 & 0 & 0\\\\ 0 & 1 & 1\\\\ 0 & 0 & 0\\end{bmatrix}$.',
              'Því er $\\dim E(1) = 1 < 2$ ($E(1) = \\text{Span}\\{(0, -1, 1)^T\\}$) og $E(5) = \\text{Span}\\{(0, 3, 1)^T\\}$ hefur vídd $1$.',
              'Alls fást aðeins $1 + 1 = 2 < 3$ línulega óháðir eiginvigrar, svo $A$ er **ekki hornalínugeranlegt**.',
            ],
            solutionTex:
              '\\dim E(1) = 1 < 2 \\implies \\text{aðeins } 2\\text{ eiginvigrar} \\implies A\\text{ ekki hornalínugeranlegt}',
            verificationTex:
              '\\text{rank}(A - I) = 2 \\implies \\dim\\text{Nul}(A - I) = 3 - 2 = 1 \\;\\checkmark',
          },
        ],
      },

      // ------------------------------------------
      // WS10 — Dæmi 4
      // ------------------------------------------
      {
        id: 'ws10_p4',
        number: 4,
        pillLabel: 'Dæmi 4',
        title: 'Ákveður & andhverfa með reglu Cramers',
        sourceTag: 'Vinnustofa 10 · Dæmi 4',
        statement:
          'Reiknið ákveður fylkjanna $A$ og $B$. Hvort fylkið er andhverfanlegt? Finnið andhverfu þess með reglu Cramers (eða aðokafylki).',
        statementTex: [
          'A = \\begin{bmatrix} 5 & -3 & 2 \\\\ -7 & 3 & -7 \\\\ 9 & -5 & 5 \\end{bmatrix}, \\qquad B = \\begin{bmatrix} 1 & -1 & 2 \\\\ 0 & 2 & 1 \\\\ 3 & 0 & 6 \\end{bmatrix}',
        ],
        visualId: 'ws10_p4',
        visualTitle: 'Rúmfræðileg þýðing $\\det$: Flöt slétta ($\\det=0$) vs. rúmmál',
        visualCaption:
          'Skiptu á milli dálka $A$ (sem fletjast í 2D sléttu svo rúmmál $= 0$) og dálka $B$ (sem spanna allt 3D rúmið).',
        subParts: [
          {
            id: 'ws10_p4_a',
            label: 'Liður (a) · Ákveða A',
            question: 'Reiknið ákveðuna $\\det A$ og ákvarðið hvort $A$ sé andhverfanlegt.',
            selfCheck: {
              kind: 'text',
              prompt: 'Tékka ákveðuna $\\det A$:',
              placeholder: 'Sláðu inn tölu, t.d. k',
              validate: expectOrderedScalars(
                [0],
                0.05,
                '✓ Rétt! $\\det A = 0$, svo $A$ er **ekki andhverfanlegt** (reyndar gildir $4R_1 - R_2 - 3R_3 = \\mathbf{0}$).',
                'Ekki alveg — athugaðu þróun eftir fyrstu línu: $5(15 - 35) - (-3)(-35 + 63) + 2(35 - 27)$.'
              ),
            },
            hints: {
              idea: 'Þróaðu eftir fyrstu línu með formerkjamynstrinu $+, -, +$ (eða prófaðu línuaðgerðir).',
              setup:
                '$\\det A = 5\\det\\begin{bmatrix}3 & -7\\\\ -5 & 5\\end{bmatrix} - (-3)\\det\\begin{bmatrix}-7 & -7\\\\ 9 & 5\\end{bmatrix} + 2\\det\\begin{bmatrix}-7 & 3\\\\ 9 & -5\\end{bmatrix}$.',
              checkpoint: 'Millitékk: Liðirnir þrír eru $-100 + 84 + 16$.',
            },
            solutionSteps: [
              '$\\det A = 5(15 - 35) + 3(-35 + 63) + 2(35 - 27) = 5(-20) + 3(28) + 2(8) = -100 + 84 + 16 = 0$.',
              'Þar sem $\\det A = 0$ er $A$ **ekki andhverfanlegt**.',
            ],
            solutionTex: '\\det A = -100 + 84 + 16 = 0 \\implies A\\text{ er ekki andhverfanlegt}',
            verificationTex:
              '4(5,-3,2) - (-7,3,-7) - 3(9,-5,5) = (0,0,0) \\;(\\text{línur háðar}) \\;\\checkmark',
          },
          {
            id: 'ws10_p4_b',
            label: 'Liður (b) · Ákveða B',
            question: 'Reiknið ákveðuna $\\det B$ og ákvarðið hvort $B$ sé andhverfanlegt.',
            selfCheck: {
              kind: 'text',
              prompt: 'Tékka ákveðuna $\\det B$:',
              placeholder: 'Sláðu inn tölu, t.d. k',
              validate: expectOrderedScalars(
                [-3],
                0.05,
                '✓ Hárrétt! $\\det B = -3 \\neq 0$, svo $B$ er **andhverfanlegt**!',
                'Ekki alveg — þróaðu eftir 1. dálki (þar er núll í 2. línu!): $1(12 - 0) - 0 + 3(-1 - 4)$.'
              ),
            },
            hints: {
              idea: 'Veldu línu eða dálk með núlli (t.d. 1. dálk eða 2. línu) til að spara reikning.',
              setup:
                'Þróun eftir 1. dálki gefur $1\\det\\begin{bmatrix}2 & 1\\\\ 0 & 6\\end{bmatrix} + 3\\det\\begin{bmatrix}-1 & 2\\\\ 2 & 1\\end{bmatrix}$.',
              checkpoint: 'Millitékk: $12 + 3(-5)$.',
            },
            solutionSteps: [
              'Þróum eftir 1. dálki: $\\det B = 1(2\\cdot 6 - 1\\cdot 0) - 0 + 3((-1)\\cdot 1 - 2\\cdot 2) = 12 - 15 = -3$.',
              'Þar sem $\\det B = -3 \\neq 0$ er $B$ **andhverfanlegt**.',
            ],
            solutionTex: '\\det B = -3 \\neq 0 \\implies B\\text{ er andhverfanlegt}',
            verificationTex:
              'R_3 - 3R_1 = [0,\\; 3,\\; 0] \\implies \\det B = 1\\cdot\\det\\begin{bmatrix}2&1\\\\3&0\\end{bmatrix} = -3 \\;\\checkmark',
          },
          {
            id: 'ws10_p4_c',
            label: 'Liður (c) · Andhverfa B⁻¹',
            question:
              'Notið reglu Cramers (leystu $B\\mathbf{x}_j = \\mathbf{e}_j$, eða aðokafylkið $B^{-1} = \\frac{1}{\\det B}\\text{adj}(B)$) til að finna $B^{-1}$. Sláið fyrsta dálk $B^{-1}$ inn til sannreyningar:',
            selfCheck: {
              kind: 'text',
              prompt: 'Tékka 1. dálk fylkisins $B^{-1}$:',
              placeholder: 'Sláðu inn vigur, t.d. (x₁, x₂, x₃)',
              validate: expectOrderedScalars(
                [-4, -1, 2],
                0.08,
                '✓ Rétt! Fyrsti dálkur $B^{-1}$ er $(-4, -1, 2)^T$, og allt fylkið er $B^{-1} = \\begin{bmatrix} -4 & -2 & 5/3 \\\\ -1 & 0 & 1/3 \\\\ 2 & 1 & -2/3 \\end{bmatrix}$.',
                'Ekki alveg — notaðu reglu Cramers á $B\\mathbf{x} = \\mathbf{e}_1$: $x_i = \\det(B_i(\\mathbf{e}_1)) / (-3)$ (eða athugaðu $1$-línu meðþátta í 1. dálki aðokafylkisins).'
              ),
            },
            hints: {
              idea: 'Fyrsti dálkur $B^{-1}$ er lausnin á $B\\mathbf{x} = \\mathbf{e}_1 = (1, 0, 0)^T$ skv. reglu Cramers: $x_i = \\frac{\\det B_i(\\mathbf{e}_1)}{\\det B}$.',
              setup:
                'Til dæmis gefur Cramer fyrir $x_1$: $\\det\\begin{bmatrix}1 & -1 & 2\\\\ 0 & 2 & 1\\\\ 0 & 0 & 6\\end{bmatrix} / (-3) = 12 / (-3) = -4$. Reiknaðu eins $2.$ og $3.$ dálk!',
              checkpoint:
                'Millitékk: Í $B^{-1}$ eru $1.$ og $2.$ dálkur með heiltölum, en $3.$ dálkur hefur nefnarann $3$: $(5/3,\\; 1/3,\\; -2/3)^T$.',
            },
            solutionSteps: [
              'Meðreglu Cramers (eða $B^{-1} = \\frac{1}{-3}C^T$ þar sem $C_{ij}$ er meðþáttur): $C = \\begin{bmatrix} 12 & 3 & -6 \\\\ 6 & 0 & -3 \\\\ -5 & -1 & 2 \\end{bmatrix}$.',
              'Deilum byltingunni $C^T$ með $\\det B = -3$: $B^{-1} = \\begin{bmatrix} -4 & -2 & 5/3 \\\\ -1 & 0 & 1/3 \\\\ 2 & 1 & -2/3 \\end{bmatrix}$.',
            ],
            solutionTex:
              'B^{-1} = \\begin{bmatrix} -4 & -2 & 5/3 \\\\ -1 & 0 & 1/3 \\\\ 2 & 1 & -2/3 \\end{bmatrix}',
            verificationTex:
              'B\\begin{bmatrix} -4 \\\\ -1 \\\\ 2 \\end{bmatrix} = \\begin{bmatrix} -4 + 1 + 4 \\\\ 0 - 2 + 2 \\\\ -12 + 0 + 12 \\end{bmatrix} = \\begin{bmatrix} 1 \\\\ 0 \\\\ 0 \\end{bmatrix} \\;\\checkmark',
          },
        ],
      },

      // ------------------------------------------
      // WS10 — Dæmi 5
      // ------------------------------------------
      {
        id: 'ws10_p5',
        number: 5,
        pillLabel: 'Dæmi 5',
        title: 'Vigurrúmsgildrur (Ásinn sem bregst)',
        sourceTag: 'Vinnustofa 10 · Dæmi 5',
        statement:
          'Ekkert af eftirtöldum þremur mengjum er vigurrúm (yfir $\\mathbb{R}$). Finnið í hverju tilfelli eitt vigurrúmsskilyrði (eða hlutrúmaskilyrði) sem bregst og sannreynið með skýru gagndæmi.',
        statementTex: [
          '(1)\\;\\{x_1 \\le 1000\\} \\subseteq \\mathbb{R}^3, \\qquad (2)\\; \\{\\text{ekki-hornalínufylki}\\} \\cup \\{O\\} \\subseteq M_2, \\qquad (3)\\; \\mathbb{Z}[x] \\;(\\text{heiltölustuðlar})',
        ],
        visualId: 'ws10_p5',
        visualTitle: 'Sjónræn gagndæmi um hvar lokun bregst',
        visualCaption:
          'Skiptu á milli (1) hálfrúmsins og (2) utanhafnar-fylkjanna til að sjá hvernig skölun eða samlagning skýtur punktum út úr menginu.',
        subParts: [
          {
            id: 'ws10_p5_a',
            label: 'Liður (1) · x₁ ≤ 1000',
            question:
              'Látum $S_1 = \\{(x_1, x_2, x_3) \\in \\mathbb{R}^3 \\mid x_1 \\le 1000\\}$. Hvaða skilyrði bregst (þrátt fyrir að $\\mathbf{0} \\in S_1$)?',
            selfCheck: {
              kind: 'choice',
              prompt: 'Hvaða skilyrði bregst fyrir S₁?',
              options: [
                'Bæði lokun undir samlagningu (t.d. $(600,0,0)+(600,0,0)$) og lokun undir skölun (t.d. $(-1)\\cdot(-2000,0,0)$)',
                'Núllvigurinn $\\mathbf{0}$ er ekki í $S_1$',
                'Víxlregla samlagningar $\\mathbf{u} + \\mathbf{v} = \\mathbf{v} + \\mathbf{u}$ bregst',
                '$S_1$ er reyndar hlutrúm í $\\mathbb{R}^3$',
              ],
              correctIndex: 0,
              successMsg:
                '✓ Rétt! T.d. er $\\mathbf{v} = (600, 0, 0) \\in S_1$ en $2\\mathbf{v} = (1200, 0, 0) \\notin S_1$, og $\\mathbf{w} = (-2000, 0, 0) \\in S_1$ en $(-1)\\mathbf{w} = (2000, 0, 0) \\notin S_1$.',
              errorFeedback:
                'Athugaðu: $(0,0,0)$ uppfyllir $0 \\le 1000$, en hvað gerist þegar þú margfaldar $(1000,0,0)$ með $2$?',
            },
            hints: {
              idea: 'Ójöfnuskilyrði ($\\le 1000$) heldur í núllpunktinum, en þolir ekki að þú stækkir vigur nógu mikið (eða snúir formerki við!).',
              setup:
                'Veldu $\\mathbf{u} = (600, 0, 0) \\in S_1$ og prófaðu $\\mathbf{u} + \\mathbf{u}$ eða $2\\mathbf{u}$.',
              checkpoint: 'Millitékk: Fyrsta hnitið í $2\\mathbf{u}$ verður $1200 > 1000$.',
            },
            solutionSteps: [
              'Þó að $\\mathbf{0} \\in S_1$ sé satt, þá bregst bæði **lokun undir samlagningu** og **lokun undir skölun**.',
              'Gagndæmi: $(600, 0, 0) \\in S_1$, en $2(600, 0, 0) = (1200, 0, 0) \\notin S_1$.',
            ],
            solutionTex:
              '(600,0,0) \\in S_1, \\quad \\text{en } 2(600,0,0) = (1200,0,0) \\notin S_1',
            verificationTex: '1200 > 1000 \\;\\checkmark',
          },
          {
            id: 'ws10_p5_b',
            label: 'Liður (2) · Ekki-hornalínufylki',
            question:
              'Látum $S_2 = \\{A \\in M_2 \\mid A \\text{ er ekki hornalínufylki}\\} \\cup \\{O\\}$. Hvaða skilyrði bregst hér (þótt $O \\in S_2$ og $cA \\in S_2$)?',
            selfCheck: {
              kind: 'choice',
              prompt: 'Hvaða skilyrði bregst fyrir S₂?',
              options: [
                'Lokun undir samlagningu: summa tveggja ekki-hornalínufylkja getur orðið ónúll hornalínufylki ($\\notin S_2$)',
                'Lokun undir skölun: $2A$ getur orðið hornalínufylki ef $A$ var ekki hornalínufylki',
                'Núllfylkið $O$ er ekki í $S_2$',
                'Tengiregla margföldunar $(cd)A = c(dA)$ bregst',
              ],
              correctIndex: 0,
              successMsg:
                '✓ Hárrétt! Bættu við $O$ kemur í veg fyrir að $O \\notin S_2$ og skölun bregst ekki, en *utanhafnarstökin* geta styst út í samlagningu: $\\begin{bmatrix}1 & 1\\\\0 & 0\\end{bmatrix} + \\begin{bmatrix}0 & -1\\\\0 & 1\\end{bmatrix} = I_2 \\notin S_2$!',
              errorFeedback:
                'Prófaðu að leggja saman tvö fylki úr $S_2$ þannig að stökin utan aðalhornalínunnar styttist út í núll!',
            },
            hints: {
              idea: 'Fylki er ekki hornalínufylki ef a.m.k. eitt stak utan aðalhornalínunnar er $\\neq 0$. Hvað ef tvö slík stök styttast út?',
              setup:
                'Prófaðu $A = \\begin{bmatrix} 1 & 1 \\\\ 0 & 0 \\end{bmatrix} \\in S_2$ og $B = \\begin{bmatrix} 0 & -1 \\\\ 0 & 1 \\end{bmatrix} \\in S_2$, og reiknaðu $A + B$.',
              checkpoint: 'Millitékk: $A + B = I_2$ er ónúll hornalínufylki, svo $A + B \\notin S_2$!',
            },
            solutionSteps: [
              '$O \\in S_2$ er tryggt og ef $A \\neq O$ er ekki hornalínufylki þá er $cA$ ($c\\neq 0$) það ekki heldur.',
              'Hins vegar bregst **lokun undir samlagningu**: $A = \\begin{bmatrix}1 & 1\\\\ 0 & 0\\end{bmatrix} \\in S_2$ og $B = \\begin{bmatrix}0 & -1\\\\ 0 & 1\\end{bmatrix} \\in S_2$, en $A + B = \\begin{bmatrix}1 & 0\\\\ 0 & 1\\end{bmatrix} = I_2 \\notin S_2$.',
            ],
            solutionTex:
              '\\begin{bmatrix} 1 & 1 \\\\ 0 & 0 \\end{bmatrix} + \\begin{bmatrix} 0 & -1 \\\\ 0 & 1 \\end{bmatrix} = \\begin{bmatrix} 1 & 0 \\\\ 0 & 1 \\end{bmatrix} \\notin S_2',
            verificationTex: 'I_2 \\text{ er ónúll hornalínufylki} \\implies I_2 \\notin S_2 \\;\\checkmark',
          },
          {
            id: 'ws10_p5_c',
            label: 'Liður (3) · Heiltölustuðlar',
            question:
              'Látum $S_3 = \\mathbb{Z}[x]$ vera mengi allra margliða með **heiltölustuðlum** (litið á sem mengi í raunvigurrúmi yfir $\\mathbb{R}$). Hvaða skilyrði bregst?',
            selfCheck: {
              kind: 'choice',
              prompt: 'Hvaða skilyrði bregst fyrir Z[x] yfir ℝ?',
              options: [
                'Lokun undir skölun með rauntölum: t.d. $p(x) = x \\in S_3$, en $\\frac{1}{2} p(x) = \\frac{1}{2}x \\notin S_3$',
                'Lokun undir samlagningu: summa tveggja heiltölumargliða hefur brotastuðla',
                'Núllmargliðan $0$ er ekki í $S_3$',
                'Samlagningarandhverfa $-p(x)$ er ekki í $S_3$',
              ],
              correctIndex: 0,
              successMsg:
                '✓ Rétt! Summa tveggja margliða með heiltölustuðlum hefur enn heiltölustuðla, en um leið og þú skalar með t.d. $c = \\frac{1}{2} \\in \\mathbb{R}$ fást brotastuðlar!',
              errorFeedback:
                'Í raunvigurrúmi má margfalda með *sérhverri rauntölu* $c \\in \\mathbb{R}$, eins og $c = \\frac{1}{2}$ eða $\\pi$!',
            },
            hints: {
              idea: 'Summa heiltalna er alltaf heiltala, svo hvaða aðgerð þarf til að búa til brot úr heiltölu?',
              setup: 'Taktu $p(x) = x \\in S_3$ og skalann $c = \\frac{1}{2} \\in \\mathbb{R}$.',
              checkpoint: 'Millitékk: $\\frac{1}{2}x$ hefur stuðul $\\frac{1}{2} \\notin \\mathbb{Z}$.',
            },
            solutionSteps: [
              'Samlagning heiltölustuðla helst innan $\\mathbb{Z}$, en **lokun undir rauntöluskölun** bregst.',
              'Gagndæmi: $p(x) = x \\in S_3$, en $\\frac{1}{2}p(x) = \\frac{1}{2}x \\notin S_3$.',
            ],
            solutionTex:
              'p(x) = x \\in \\mathbb{Z}[x], \\quad \\text{en } \\tfrac{1}{2}p(x) = \\tfrac{1}{2}x \\notin \\mathbb{Z}[x]',
            verificationTex: '\\tfrac{1}{2} \\in \\mathbb{R}, \\quad \\tfrac{1}{2} \\notin \\mathbb{Z} \\;\\checkmark',
          },
        ],
      },

      // ------------------------------------------
      // WS10 — Dæmi 6
      // ------------------------------------------
      {
        id: 'ws10_p6',
        number: 6,
        pillLabel: 'Dæmi 6',
        title: 'Hlutrúmapróf í $M_n$ og $\\mathbb{P}_n$',
        sourceTag: 'Vinnustofa 10 · Dæmi 6',
        statement:
          'Kannið fyrir bæði mengin hvort þau séu **hlutrúm** með því að prófa hlutrúmaskilyrðin þrjú: (1) efri þríhyrningsfylki í $M_n$, og (2) margliður í $\\mathbb{P}_n$ með $p(0) = 0$.',
        statementTex: [
          'H_1 = \\{A \\in M_n \\mid A \\text{ efri þríhyrnings}\\}, \\qquad H_2 = \\{p \\in \\mathbb{P}_n \\mid p(0) = 0\\}',
        ],
        visualId: 'ws10_p6',
        visualTitle: 'Hvers vegna $p(0)=0$ helst en $p(0)=1$ brotnar við samlagningu',
        visualCaption:
          'Skiptu á milli $p(0)=0$ (allan tímann í upphafspunktinum!) og $p(0)=1$ (summan stekkur upp í $2$).',
        subParts: [
          {
            id: 'ws10_p6_a',
            label: 'Liður (a) · Efri þríhyrningsfylki',
            question: 'Eru efri þríhyrningsfylki af stærð $n \\times n$ ($A_{ij} = 0$ þegar $i > j$) hlutrúm í $M_n$?',
            selfCheck: {
              kind: 'choice',
              prompt: 'Er mengi efri þríhyrningsfylkja hlutrúm í M_n?',
              options: [
                'Já, hlutrúm — núllfylkið uppfyllir $0=0$ fyrir $i>j$, og $0+0=0$, $c\\cdot 0=0$ undir hornalínu',
                'Nei, því efri þríhyrningsfylki eru ekki öll andhverfanleg',
                'Nei, því summa tveggja efri þríhyrningsfylkja getur fengið stök undir hornalínu',
                'Já, en aðeins ef hornalínustökin eru ólík núlli',
              ],
              correctIndex: 0,
              successMsg:
                '✓ Rétt! Öll þrjú skilyrðin standast beint út frá skilgreiningunni $A_{ij} = 0$ þegar $i > j$.',
              errorFeedback:
                'Athugaðu hvað gerist við stökin neðan við hornalínuna ($i > j$) þegar þú leggur saman tvö fylki eða margfaldar með $c$!',
            },
            hints: {
              idea: 'Efri þríhyrningsfylki er einfaldlega fylki sem hefur núll í öllum hnitum með $i > j$.',
              setup:
                'Athugaðu fyrir $i > j$: (1) $O_{ij} = 0$, (2) $(A+B)_{ij} = A_{ij} + B_{ij} = 0 + 0 = 0$, og (3) $(cA)_{ij} = c\\cdot A_{ij} = c\\cdot 0 = 0$.',
              checkpoint: 'Millitékk: Andhverfanleiki fylkja kemur hlutrúmaprófinu ekkert við — hlutrúm krefst aðeins $O$, $A+B$ og $cA$.',
            },
            solutionSteps: [
              '1) Núllfylkið $O$ hefur öll stök $0$, svo sérstaklega $O_{ij} = 0$ fyrir $i > j$ ($O \\in H_1$).',
              '2) Ef $A, B \\in H_1$, þá gildir $(A+B)_{ij} = A_{ij} + B_{ij} = 0 + 0 = 0$ fyrir $i > j$ ($A+B \\in H_1$).',
              '3) Ef $c \\in \\mathbb{R}$, þá er $(cA)_{ij} = c A_{ij} = 0$ fyrir $i > j$ ($cA \\in H_1$).',
            ],
            solutionTex:
              'i > j \\implies (A+B)_{ij} = 0 + 0 = 0, \\quad (cA)_{ij} = c\\cdot 0 = 0 \\;(\\text{hlutrúm})',
            verificationTex:
              '\\begin{bmatrix} a & b \\\\ 0 & d \\end{bmatrix} + c\\begin{bmatrix} e & f \\\\ 0 & g \\end{bmatrix} = \\begin{bmatrix} a+ce & b+cf \\\\ 0 & d+cg \\end{bmatrix} \\in H_1 \\;\\checkmark',
          },
          {
            id: 'ws10_p6_b',
            label: 'Liður (b) · Margliður með p(0) = 0',
            question: 'Er mengið $H_2 = \\{p \\in \\mathbb{P}_n \\mid p(0) = 0\\}$ hlutrúm í $\\mathbb{P}_n$?',
            selfCheck: {
              kind: 'choice',
              prompt: 'Er H₂ hlutrúm í P_n?',
              options: [
                'Já, hlutrúm — núllmargliðan gefur $0(0)=0$, $(p+q)(0)=0+0=0$ og $(cp)(0)=c\\cdot 0=0$',
                'Nei, því fastamargliður uppfylla ekki $p(0)=0$',
                'Nei, því $p(x) = x$ uppfyllir $p(0)=0$ en $p(1)=1 \\neq 0$',
                'Já, en aðeins þegar $n \\le 2$',
              ],
              correctIndex: 0,
              successMsg:
                '✓ Hárrétt! $H_2$ er í raun $\\text{Span}\\{x, x^2, \\dots, x^n\\}$ (vídd $n$), þ.e. kjarni línulegu vörpunarinnar $p \\mapsto p(0)$.',
              errorFeedback:
                'Athugaðu einfaldlega $0(0)$, $(p+q)(0) = p(0) + q(0)$, og $(cp)(0) = c\\,p(0)$!',
            },
            hints: {
              idea: 'Það að setja $x = 0$ inn í margliðu gefur bara fastaliðinn $a_0$.',
              setup:
                'Prófathugaðu skilyrðin þrjú á $p(0) = 0$: núllmargliðan, summan $(p+q)(0)$ og skölunin $(cp)(0)$.',
              checkpoint: 'Millitékk: $p(0) = 0$ þýðir $p(x) = a_1 x + a_2 x^2 + \\dots + a_n x^n$.',
            },
            solutionSteps: [
              '1) Núllmargliðan $0(x) = 0$ uppfyllir $0(0) = 0$.',
              '2) Ef $p(0) = 0$ og $q(0) = 0$, þá er $(p+q)(0) = p(0) + q(0) = 0 + 0 = 0$.',
              '3) Ef $c \\in \\mathbb{R}$, þá er $(cp)(0) = c\\,p(0) = c\\cdot 0 = 0$.',
            ],
            solutionTex:
              'H_2 = \\{p \\in \\mathbb{P}_n \\mid p(0) = 0\\} = \\text{Span}\\{x, x^2, \\dots, x^n\\} \\;(\\text{hlutrúm})',
            verificationTex: '(p+q)(0) = 0+0 = 0, \\qquad (cp)(0) = c\\cdot 0 = 0 \\;\\checkmark',
          },
        ],
      },

      // ------------------------------------------
      // WS10 — Dæmi 7
      // ------------------------------------------
      {
        id: 'ws10_p7',
        number: 7,
        pillLabel: 'Dæmi 7',
        title: 'Víddarsetningin, $\\text{Nul } A$ og $\\text{Col } A$',
        sourceTag: 'Vinnustofa 10 · Dæmi 7',
        statement:
          '(a) $327 \\times 270$ fylki hefur núllvídd $145$; hver er myndvíddin og vídd línurúmsins? (b) Finnið grunna fyrir $\\text{Nul } A$ og $\\text{Col } A$, auk formengis, bakmengis og vídda fyrir $A$ hér að neðan.',
        statementTex: [
          'A = \\begin{bmatrix} 1 & 0 & -3 & 2 \\\\ 0 & 1 & -5 & 4 \\\\ 3 & -2 & 1 & -2 \\end{bmatrix}',
        ],
        visualId: 'ws10_p7',
        visualTitle: 'Dálkar $A$ spanna $2$-víðu sléttuna $\\text{Col } A \\subseteq \\mathbb{R}^3$',
        visualCaption:
          'Allir fjórir dálkar fylkisins $A$ liggja í sömu sléttunni sem fyrstu tveir forystudálkarnir spanna.',
        subParts: [
          {
            id: 'ws10_p7_a',
            label: 'Liður (a) · 327×270 fylki',
            question:
              '$327 \\times 270$ fylki $M$ hefur núllvídd $145$. Hver er myndvíddin ($\\text{rank } M$) og vídd línurúmsins ($\\dim\\text{Row } M$)?',
            selfCheck: {
              kind: 'text',
              prompt: 'Tékka $\\text{rank } M,\\; \\dim(\\text{Row } M)$ í réttri röð:',
              placeholder: 'Sláðu inn tvær tölur, t.d. r, d',
              validate: (raw: string) => {
                const parsed = parseScalarList(raw);
                if (!parsed || parsed.length !== 2) {
                  return {
                    ok: false,
                    feedback: 'Sláðu inn tvær tölur, t.d. r, d.',
                  };
                }
                if (Math.abs(parsed[0] - 182) <= 0.5) {
                  return {
                    ok: false,
                    feedback:
                      'Gildra! Víddarsetningin notar fjölda **dálka** ($270$), ekki fjölda lína ($327$)!',
                  };
                }
                return Math.abs(parsed[0] - 125) <= 0.05 && Math.abs(parsed[1] - 125) <= 0.05
                  ? {
                      ok: true,
                      feedback:
                        '✓ Rétt! $\\text{rank } M = 270 - 145 = 125$, og vídd línurúmsins er alltaf jöfn myndvíddinni: $\\dim(\\text{Row } M) = 125$.',
                    }
                  : {
                      ok: false,
                      feedback:
                        'Ekki alveg — notaðu $\\text{rank } M + \\text{nullity } M = n$ (fjöldi dálka) og $\\dim(\\text{Row } M) = \\text{rank } M$.',
                    };
              },
            },
            hints: {
              idea: 'Víddarsetningin gildir um fjölda *dálka* $n$, óháð fjölda lína $m$. Og vídd línurúms er alltaf jöfn myndvídd!',
              setup: '$\\text{rank } M + 145 = 270 \\implies \\text{rank } M = 270 - 145$.',
              checkpoint: 'Millitékk: Talan $327$ er aukaupplýsing sem þarf ekki í formúluna.',
            },
            solutionSteps: [
              'Fjöldi dálka er $n = 270$, svo $\\text{rank } M = 270 - 145 = 125$.',
              'Þar sem $\\dim(\\text{Row } M) = \\dim(\\text{Col } M) = \\text{rank } M$ er vídd línurúmsins einnig $125$.',
            ],
            solutionTex:
              '\\text{rank } M = 270 - 145 = 125, \\qquad \\dim(\\text{Row } M) = 125',
            verificationTex: '125 + 145 = 270 = \\text{fjöldi dálka} \\;\\checkmark',
          },
          {
            id: 'ws10_p7_b',
            label: 'Liður (b) · Víddir A',
            question:
              'Setjið fylkið $A = \\begin{bmatrix} 1 & 0 & -3 & 2 \\\\ 0 & 1 & -5 & 4 \\\\ 3 & -2 & 1 & -2 \\end{bmatrix}$ á rutt tröppuform (RREF) á blaði og finnið $\\text{rank } A$ og $\\text{nullity } A$.',
            selfCheck: {
              kind: 'text',
              prompt: 'Tékka $\\text{rank } A,\\; \\text{nullity } A$:',
              placeholder: 'Sláðu inn tvær tölur, t.d. r, k',
              validate: expectOrderedScalars(
                [2, 2],
                0.05,
                '✓ Hárrétt! Neðsta línan eyðist út í núll ($R_3 = 3R_1 - 2R_2$), svo $\\text{rank } A = 2$ og $\\text{nullity } A = 2$.',
                'Ekki alveg — athugaðu línuaðgerðina $R_3 \\leftarrow R_3 - 3R_1 + 2R_2$!'
              ),
            },
            hints: {
              idea: 'Fyrstu tveir dálkarnir hafa þegar $1$ og $0$ í efri tveimur línunum — eyddu aðeins $3$ og $-2$ úr neðstu línunni!',
              setup:
                'Reiknaðu $R_3 - 3R_1 = [0, -2, 10, -8]$ og leggðu svo $2R_2 = [0, 2, -10, 8]$ við!',
              checkpoint:
                'Millitékk: Rutta tröppuformið er $\\begin{bmatrix} 1 & 0 & -3 & 2 \\\\ 0 & 1 & -5 & 4 \\\\ 0 & 0 & 0 & 0 \\end{bmatrix}$.',
            },
            solutionSteps: [
              '$R_3 - 3R_1 + 2R_2 = [0, 0, 0, 0]$, svo fylkið er þegar á RREF eftir eitt skref.',
              'Þar sem forystudálkarnir eru $2$ ($1.$ og $2.$) er $\\text{rank } A = 2$ og $\\text{nullity } A = 4 - 2 = 2$.',
            ],
            solutionTex:
              '\\text{RREF}(A) = \\begin{bmatrix} 1 & 0 & -3 & 2 \\\\ 0 & 1 & -5 & 4 \\\\ 0 & 0 & 0 & 0 \\end{bmatrix}, \\qquad \\text{rank } A = 2, \\;\\text{nullity } A = 2',
            verificationTex: '3R_1 - 2R_2 = R_3, \\quad 2 + 2 = 4 \\;\\checkmark',
          },
          {
            id: 'ws10_p7_c',
            label: 'Liður (c) · Grunnar & rúm',
            question:
              'Finnið grunna fyrir $\\text{Nul } A$ og $\\text{Col } A$ og tilgreinið formengi og bakmengi vörpunarinnar $\\mathbf{x} \\mapsto A\\mathbf{x}$.',
            selfCheck: {
              kind: 'choice',
              prompt: 'Veldu réttu grunnana, formengið og bakmengið:',
              options: [
                'Formengi $\\mathbb{R}^4$, bakmengi $\\mathbb{R}^3$; $\\text{Nul } A = \\text{Span}\\{(3,5,1,0)^T, (-2,-4,0,1)^T\\}$ og $\\text{Col } A = \\text{Span}\\{(1,0,3)^T, (0,1,-2)^T\\}$',
                'Formengi $\\mathbb{R}^4$, bakmengi $\\mathbb{R}^3$; $\\text{Nul } A = \\text{Span}\\{(-3,-5,1,0)^T, (2,4,0,1)^T\\}$ og $\\text{Col } A = \\text{Span}\\{(1,0,0)^T, (0,1,0)^T\\}$',
                'Formengi $\\mathbb{R}^3$, bakmengi $\\mathbb{R}^4$; $\\text{Col } A = \\text{Span}\\{(1,0,3)^T, (0,1,-2)^T\\}$',
                'Formengi $\\mathbb{R}^4$, bakmengi $\\mathbb{R}^3$; $\\text{Nul } A = \\text{Span}\\{(3,5,1,0)^T, (-2,-4,0,1)^T\\}$ og $\\text{Col } A = \\text{Span}\\{(1,0,0)^T, (0,1,0)^T\\}$',
              ],
              correctIndex: 0,
              successMsg:
                '✓ Hárrétt! Passaðu bæði formerkjaskiptin þegar frjálsu breyturnar færast yfir jafnaðarmerkið í $\\text{Nul } A$ og að taka upprunalegu dálkana fyrir $\\text{Col } A$.',
              errorFeedback:
                'Athugaðu: (1) $x_1 - 3x_3 + 2x_4 = 0 \\implies x_1 = +3x_3 - 2x_4$, og (2) dálkar $\\text{Col } A$ koma úr *upprunalega* $A$ (ekki RREF)!',
            },
            hints: {
              idea: 'Úr $A\\mathbf{x} = \\mathbf{0}$ skiptir þú um formerki á frjálsu breytunum þegar þær fara hægra megin við $=$, en fyrir $\\text{Col } A$ tekur þú $1.$ og $2.$ dálk úr upprunalega $A$.',
              setup:
                '$x_1 = 3x_3 - 2x_4$, $x_2 = 5x_3 - 4x_4$. Settu fyrst $(x_3, x_4) = (1,0)$ og svo $(0,1)$.',
              checkpoint:
                'Millitékk: $A\\mathbf{x}$ margfaldar $3\\times 4$ fylki við $4$-vigur og skilar $3$-vigri, svo $T_A: \\mathbb{R}^4 \\to \\mathbb{R}^3$.',
            },
            solutionSteps: [
              'Úr RREF: $x_1 = 3x_3 - 2x_4$ og $x_2 = 5x_3 - 4x_4$, svo $\\text{Nul } A = \\text{Span}\\{(3,5,1,0)^T, (-2,-4,0,1)^T\\}$.',
              'Forystudálkar $1$ og $2$ úr upprunalega $A$ gefa $\\text{Col } A = \\text{Span}\\{(1,0,3)^T, (0,1,-2)^T\\}$. Formengi $\\mathbb{R}^4$, bakmengi $\\mathbb{R}^3$.',
            ],
            solutionTex:
              '\\text{Nul } A = \\text{Span}\\left\\{\\begin{bmatrix}3\\\\5\\\\1\\\\0\\end{bmatrix}, \\begin{bmatrix}-2\\\\-4\\\\0\\\\1\\end{bmatrix}\\right\\}, \\qquad \\text{Col } A = \\text{Span}\\left\\{\\begin{bmatrix}1\\\\0\\\\3\\end{bmatrix}, \\begin{bmatrix}0\\\\1\\\\-2\\end{bmatrix}\\right\\}',
            verificationTex:
              '\\begin{bmatrix} 1 & 0 & -3 & 2 \\\\ 0 & 1 & -5 & 4 \\\\ 3 & -2 & 1 & -2 \\end{bmatrix}\\begin{bmatrix} 3 \\\\ 5 \\\\ 1 \\\\ 0 \\end{bmatrix} = \\begin{bmatrix} 0 \\\\ 0 \\\\ 0 \\end{bmatrix} \\;\\checkmark',
          },
        ],
      },

      // ------------------------------------------
      // WS10 — Dæmi 8
      // ------------------------------------------
      {
        id: 'ws10_p8',
        number: 8,
        pillLabel: 'Dæmi 8',
        title: 'Hnitaskiptafylki í $\\mathbb{R}^3$ og $\\mathbb{R}^2$',
        sourceTag: 'Vinnustofa 10 · Dæmi 8',
        statement:
          '(a) Látum $\\mathcal{B} = \\{(1,0,0),\\; (1,1,0),\\; (1,1,1)\\}$ í $\\mathbb{R}^3$. Finnið $P_{E\\leftarrow\\mathcal{B}}$ og $P_{\\mathcal{B}\\leftarrow E}$. (b) Látum $\\mathcal{B} = \\{(1,2),\\; (1,3)\\}$ og $\\mathcal{C} = \\{(1,1),\\; (1,-1)\\}$ í $\\mathbb{R}^2$. Finnið hnitaskiptafylkið $P_{\\mathcal{C}\\leftarrow\\mathcal{B}}$.',
        statementTex: [
          '\\text{(a) } \\mathcal{B} = \\{(1,0,0),(1,1,0),(1,1,1)\\}, \\qquad \\text{(b) } \\mathcal{B} = \\{(1,2),(1,3)\\},\\; \\mathcal{C} = \\{(1,1),(1,-1)\\}',
        ],
        visualId: 'ws10_p8',
        visualTitle: 'Tvö skáhallt hnitakerfi ($\\mathcal{B}$ og $\\mathcal{C}$) í $\\mathbb{R}^2$',
        visualCaption:
          'Skiptu á milli grunnnetsins $\\mathcal{B}$ og grunnnetsins $\\mathcal{C}$ til að sjá hvernig sömu vigrar mælast í ólíkum hnitum.',
        subParts: [
          {
            id: 'ws10_p8_a',
            label: 'Liður (a) · Hnitaskipti í ℝ³',
            question:
              'Skrifið upp $P_{E\\leftarrow\\mathcal{B}}$ og finnið andhverfu þess $P_{\\mathcal{B}\\leftarrow E}$. Sláið fyrstu línu $P_{\\mathcal{B}\\leftarrow E}$ inn til sannreyningar:',
            selfCheck: {
              kind: 'text',
              prompt: 'Tékka fyrstu línu $P_{\\mathcal{B}\\leftarrow E}$ (þrjár tölur):',
              placeholder: 'Sláðu inn 3 tölur, t.d. a, b, c',
              validate: expectOrderedScalars(
                [1, -1, 0],
                0.05,
                '✓ Rétt! $P_{\\mathcal{B}\\leftarrow E} = \\begin{bmatrix} 1 & -1 & 0 \\\\ 0 & 1 & -1 \\\\ 0 & 0 & 1 \\end{bmatrix}$ — það reiknar einmitt mismuninn $(x_1 - x_2,\\; x_2 - x_3,\\; x_3)^T$!',
                'Ekki alveg — stilltu upp $[P_{E\\leftarrow\\mathcal{B}} \\mid I_3]$ og ryddu upp, eða hugsaðu um hvaða línulega samantekt af $(1,0,0), (1,1,0), (1,1,1)$ gefur $\\mathbf{e}_1, \\mathbf{e}_2, \\mathbf{e}_3$!'
              ),
            },
            hints: {
              idea: '$P_{E\\leftarrow\\mathcal{B}}$ hefur grunnvigrana í $\\mathcal{B}$ sem dálka, og $P_{\\mathcal{B}\\leftarrow E}$ er andhverfa þess.',
              setup:
                'Línuaðgerðir á $\\begin{bmatrix} 1 & 1 & 1 & | & 1 & 0 & 0 \\\\ 0 & 1 & 1 & | & 0 & 1 & 0 \\\\ 0 & 0 & 1 & | & 0 & 0 & 1 \\end{bmatrix}$: gerðu $R_2 - R_3$ og svo $R_1 - R_2 - R_3$ (eða einfaldlega $R_1 - R_2$ strax í upphafi!).',
              checkpoint:
                'Millitékk: Prófathugaðu t.d. að $\\mathbf{e}_2 = (0,1,0)^T = -(1,0,0) + (1,1,0)$, svo $2.$ dálkur $P_{\\mathcal{B}\\leftarrow E}$ er $(-1, 1, 0)^T$.',
            },
            solutionSteps: [
              '$P_{E\\leftarrow\\mathcal{B}} = \\begin{bmatrix} 1 & 1 & 1 \\\\ 0 & 1 & 1 \\\\ 0 & 0 & 1 \\end{bmatrix}$.',
              'Með línuaðgerðunum $R_1 - R_2$ og $R_2 - R_3$ á $\\left[P_{E\\leftarrow\\mathcal{B}} \\mid I_3\\right]$ fæst $P_{\\mathcal{B}\\leftarrow E} = \\begin{bmatrix} 1 & -1 & 0 \\\\ 0 & 1 & -1 \\\\ 0 & 0 & 1 \\end{bmatrix}$.',
            ],
            solutionTex:
              'P_{E\\leftarrow\\mathcal{B}} = \\begin{bmatrix} 1 & 1 & 1 \\\\ 0 & 1 & 1 \\\\ 0 & 0 & 1 \\end{bmatrix}, \\qquad P_{\\mathcal{B}\\leftarrow E} = \\begin{bmatrix} 1 & -1 & 0 \\\\ 0 & 1 & -1 \\\\ 0 & 0 & 1 \\end{bmatrix}',
            verificationTex:
              '\\begin{bmatrix} 1 & 1 & 1 \\\\ 0 & 1 & 1 \\\\ 0 & 0 & 1 \\end{bmatrix}\\begin{bmatrix} 1 & -1 & 0 \\\\ 0 & 1 & -1 \\\\ 0 & 0 & 1 \\end{bmatrix} = I_3 \\;\\checkmark',
          },
          {
            id: 'ws10_p8_b',
            label: 'Liður (b) · Hnitaskipti í ℝ²',
            question:
              'Finnið hnitaskiptafylkið $P_{\\mathcal{C}\\leftarrow\\mathcal{B}} = P_{\\mathcal{C}}^{-1} P_{\\mathcal{B}}$ fyrir $\\mathcal{B} = \\{(1,2), (1,3)\\}$ og $\\mathcal{C} = \\{(1,1), (1,-1)\\}$. Sláið öll 4 stökin inn línu fyrir línu:',
            selfCheck: {
              kind: 'text',
              prompt: 'Tékka stökin fjögur í $P_{\\mathcal{C}\\leftarrow\\mathcal{B}}$ (línu fyrir línu; má nota brot):',
              placeholder: 'Sláðu inn 4 tölur, t.d. a, b, c, d',
              validate: expectOrderedScalars(
                [1.5, 2, -0.5, -1],
                0.05,
                '✓ Hárrétt! $P_{\\mathcal{C}\\leftarrow\\mathcal{B}} = \\begin{bmatrix} 3/2 & 2 \\\\ -1/2 & -1 \\end{bmatrix}$.',
                'Ekki alveg — athugaðu $P_{\\mathcal{C}}^{-1} = \\frac{1}{2}\\begin{bmatrix}1 & 1\\\\ 1 & -1\\end{bmatrix}$ og margfaldaðu við $P_{\\mathcal{B}} = \\begin{bmatrix}1 & 1\\\\ 2 & 3\\end{bmatrix}$!'
              ),
            },
            hints: {
              idea: 'Notaðu jöfnuna $P_{\\mathcal{C}\\leftarrow\\mathcal{B}} = P_{\\mathcal{C}}^{-1} P_{\\mathcal{B}}$ (eða ryddu $[P_{\\mathcal{C}} \\mid P_{\\mathcal{B}}]$ í $[I_2 \\mid P_{\\mathcal{C}\\leftarrow\\mathcal{B}}]$).',
              setup:
                'Settu upp $P_{\\mathcal{C}} = \\begin{bmatrix} 1 & 1 \\\\ 1 & -1 \\end{bmatrix}$ ($\\det P_{\\mathcal{C}} = -2$) og $P_{\\mathcal{B}} = \\begin{bmatrix} 1 & 1 \\\\ 2 & 3 \\end{bmatrix}$. Reiknaðu $P_{\\mathcal{C}}^{-1} P_{\\mathcal{B}}$.',
              checkpoint:
                'Millitékk: $P_{\\mathcal{C}}^{-1} P_{\\mathcal{B}} = \\frac{1}{2}\\begin{bmatrix} 1 & 1 \\\\ 1 & -1 \\end{bmatrix}\\begin{bmatrix} 1 & 1 \\\\ 2 & 3 \\end{bmatrix} = \\frac{1}{2}\\begin{bmatrix} 3 & 4 \\\\ -1 & -2 \\end{bmatrix}$.',
            },
            solutionSteps: [
              '$P_{\\mathcal{C}} = \\begin{bmatrix} 1 & 1 \\\\ 1 & -1 \\end{bmatrix}$ hefur $\\det P_{\\mathcal{C}} = -2$, svo $P_{\\mathcal{C}}^{-1} = \\frac{1}{2}\\begin{bmatrix} 1 & 1 \\\\ 1 & -1 \\end{bmatrix}$.',
              '$P_{\\mathcal{C}\\leftarrow\\mathcal{B}} = P_{\\mathcal{C}}^{-1} P_{\\mathcal{B}} = \\frac{1}{2}\\begin{bmatrix} 1 & 1 \\\\ 1 & -1 \\end{bmatrix}\\begin{bmatrix} 1 & 1 \\\\ 2 & 3 \\end{bmatrix} = \\begin{bmatrix} 3/2 & 2 \\\\ -1/2 & -1 \\end{bmatrix}$.',
            ],
            solutionTex:
              'P_{\\mathcal{C}\\leftarrow\\mathcal{B}} = \\begin{bmatrix} 3/2 & 2 \\\\ -1/2 & -1 \\end{bmatrix}',
            verificationTex:
              '\\tfrac{3}{2}\\begin{bmatrix}1\\\\1\\end{bmatrix} - \\tfrac{1}{2}\\begin{bmatrix}1\\\\-1\\end{bmatrix} = \\begin{bmatrix}1\\\\2\\end{bmatrix} = \\mathbf{b}_1 \\;\\checkmark, \\qquad 2\\begin{bmatrix}1\\\\1\\end{bmatrix} - 1\\begin{bmatrix}1\\\\-1\\end{bmatrix} = \\begin{bmatrix}1\\\\3\\end{bmatrix} = \\mathbf{b}_2 \\;\\checkmark',
          },
        ],
      },
    ],
  },

  {
    id: 'ws11',
    number: 11,
    title: 'Vinnustofa 11',
    shortTitle: 'Vinnustofa 11',
    subtitle: 'Hornalínugering, Markov & tvinntölur',
    description:
      'Gagnvirk leiðsögn við æfingadæmin úr Vinnustofu 11: hornalínugering fylkja, Markov-fólksflutningar, speglun í margliðurúminu $\\mathbb{P}_3$ og grunnaðgerðir tvinntalna.',
    problems: [
      // ------------------------------------------
      // WS11 — Dæmi 1
      // ------------------------------------------
      {
        id: 'ws11_p1',
        number: 1,
        pillLabel: 'Dæmi 1',
        title: 'Hornalínugering og veldi $A^5$',
        sourceTag: 'Vinnustofa 11 · Dæmi 1',
        statement:
          'Látum $A = \\begin{bmatrix} 2 & 1 \\\\ 1 & 2 \\end{bmatrix}$ og $\\mathbf{x} = \\begin{bmatrix} 3 \\\\ 2 \\end{bmatrix}$. Finnið eigingildi og eiginvigra $A$, hornalínugerið $A = PDP^{-1}$ og reiknið $A^5$ og $A^5\\mathbf{x}$.',
        statementTex: [
          'A = \\begin{bmatrix} 2 & 1 \\\\ 1 & 2 \\end{bmatrix}, \\qquad \\mathbf{x} = \\begin{bmatrix} 3 \\\\ 2 \\end{bmatrix}',
        ],
        visualId: 'ws11_p1',
        visualTitle: 'Eiginvigrar & áhrif $A^k$ á $\\mathbf{x}$',
        visualCaption:
          'Renndu $k$ frá $0$ upp í $5$ til að sjá hvernig $A^k\\mathbf{x}$ dregst æ nær annarri eiginlínunni þegar $k$ stækkar.',
        subParts: [
          {
            id: 'ws11_p1_a',
            label: 'Liður (a)',
            question:
              'Finnið eigingildi fylkisins $A$ og samsvarandi eiginvigra $\\mathbf{v}_1, \\mathbf{v}_2$.',
            selfCheck: {
              kind: 'text',
              prompt: 'Tékka eigingildin:',
              placeholder: 'Sláðu inn eigingildi, t.d. a, b',
              validate: expectUnorderedScalars(
                [3, 1],
                0.05,
                '✓ Rétt! Eigingildin eru $\\lambda_1 = 3$ og $\\lambda_2 = 1$. Mundu að finna líka eiginvigrana á blaði!',
                'Ekki alveg — athugaðu kennijöfnuna $\\det(A - \\lambda I) = (2 - \\lambda)^2 - 1 = 0$ (eða Vísbendingu 3).'
              ),
            },
            hints: {
              idea: 'Eigingildi $A$ eru rætur kennijöfnunnar $\\det(A - \\lambda I) = 0$. Þar sem $A$ er $2 \\times 2$ samhverft fylki færðu tvö rauneigingildi og hornrétta eiginvigra.',
              setup:
                'Settu upp $\\det\\begin{bmatrix} 2 - \\lambda & 1 \\\\ 1 & 2 - \\lambda \\end{bmatrix} = 0$, og leystu síðan $(A - \\lambda_i I)\\mathbf{v}_i = \\mathbf{0}$ fyrir hvort $\\lambda_i$.',
              checkpoint:
                'Millitékk: Kennimargliðan einfaldast í $\\lambda^2 - 4\\lambda + 3 = (\\lambda - 3)(\\lambda - 1) = 0$.',
            },
            solutionSteps: [
              'Kennijafna: $(2 - \\lambda)^2 - 1 = \\lambda^2 - 4\\lambda + 3 = (\\lambda - 3)(\\lambda - 1) = 0$, svo $\\lambda_1 = 3$ og $\\lambda_2 = 1$.',
              'Fyrir $\\lambda_1 = 3$: $(A - 3I)\\mathbf{v}_1 = \\begin{bmatrix}-1 & 1\\\\ 1 & -1\\end{bmatrix}\\mathbf{v}_1 = \\mathbf{0} \\implies \\mathbf{v}_1 = \\begin{bmatrix}1\\\\ 1\\end{bmatrix}$.',
              'Fyrir $\\lambda_2 = 1$: $(A - I)\\mathbf{v}_2 = \\begin{bmatrix}1 & 1\\\\ 1 & 1\\end{bmatrix}\\mathbf{v}_2 = \\mathbf{0} \\implies \\mathbf{v}_2 = \\begin{bmatrix}1\\\\ -1\\end{bmatrix}$.',
            ],
            solutionTex:
              '\\lambda_1 = 3,\\; \\mathbf{v}_1 = \\begin{bmatrix} 1 \\\\ 1 \\end{bmatrix}, \\qquad \\lambda_2 = 1,\\; \\mathbf{v}_2 = \\begin{bmatrix} 1 \\\\ -1 \\end{bmatrix}',
            verificationTex:
              'A\\mathbf{v}_1 = \\begin{bmatrix} 3 \\\\ 3 \\end{bmatrix} = 3\\mathbf{v}_1 \\;\\checkmark, \\qquad A\\mathbf{v}_2 = \\begin{bmatrix} 1 \\\\ -1 \\end{bmatrix} = 1\\mathbf{v}_2 \\;\\checkmark',
          },
          {
            id: 'ws11_p1_b',
            label: 'Liður (b)',
            question:
              'Skrifið $A = PDP^{-1}$ með því að velja réttröðuð fylki $P$ og $D$.',
            selfCheck: {
              kind: 'choice',
              prompt: 'Hvert par fylkja uppfyllir $A = PDP^{-1}$?',
              options: [
                '$P = \\begin{bmatrix} 1 & 1 \\\\ 1 & -1 \\end{bmatrix}, \\quad D = \\begin{bmatrix} 3 & 0 \\\\ 0 & 1 \\end{bmatrix}$',
                '$P = \\begin{bmatrix} 1 & 1 \\\\ 1 & -1 \\end{bmatrix}, \\quad D = \\begin{bmatrix} 1 & 0 \\\\ 0 & 3 \\end{bmatrix}$',
                '$P = \\begin{bmatrix} 1 & 1 \\\\ -1 & 1 \\end{bmatrix}, \\quad D = \\begin{bmatrix} 3 & 0 \\\\ 0 & 1 \\end{bmatrix}$',
                '$P = \\begin{bmatrix} 3 & 0 \\\\ 0 & 1 \\end{bmatrix}, \\quad D = \\begin{bmatrix} 1 & 1 \\\\ 1 & -1 \\end{bmatrix}$',
              ],
              correctIndex: 0,
              successMsg:
                '✓ Rétt! Fyrsti dálkur $P$ er $(1,1)^T$ sem svarar til $\\lambda_1 = 3$ í efra vinstra horni $D$.',
              errorFeedback:
                'Ekki alveg — passaðu að $i$-ti dálkur $P$ svari nákvæmlega til $i$-ta eigingildisins á hornalínu $D$!',
            },
            hints: {
              idea: 'Dálkar $P$ eru eiginvigrarnir og hornalínustök $D$ eru samsvarandi eigingildi í *nákvæmlega sömu röð*.',
              setup:
                'Settu $P = \\begin{bmatrix} \\mathbf{v}_1 & \\mathbf{v}_2 \\end{bmatrix}$ og $D = \\begin{bmatrix} \\lambda_1 & 0 \\\\ 0 & \\lambda_2 \\end{bmatrix}$, og finndu $P^{-1} = \\frac{1}{\\det P}\\begin{bmatrix} d & -b \\\\ -c & a \\end{bmatrix}$.',
              checkpoint:
                'Millitékk: $\\det P = (1)(-1) - (1)(1) = -2$, svo $P^{-1} = \\frac{1}{2}\\begin{bmatrix} 1 & 1 \\\\ 1 & -1 \\end{bmatrix}$.',
            },
            solutionSteps: [
              'Með $\\mathbf{v}_1 = (1,1)^T$ (fyrir $\\lambda_1 = 3$) og $\\mathbf{v}_2 = (1,-1)^T$ (fyrir $\\lambda_2 = 1$) fæst:',
              '$P = \\begin{bmatrix} 1 & 1 \\\\ 1 & -1 \\end{bmatrix}$, $D = \\begin{bmatrix} 3 & 0 \\\\ 0 & 1 \\end{bmatrix}$, og $P^{-1} = \\frac{1}{2}\\begin{bmatrix} 1 & 1 \\\\ 1 & -1 \\end{bmatrix}$.',
            ],
            solutionTex:
              'A = \\begin{bmatrix} 1 & 1 \\\\ 1 & -1 \\end{bmatrix}\\begin{bmatrix} 3 & 0 \\\\ 0 & 1 \\end{bmatrix}\\left(\\frac{1}{2}\\begin{bmatrix} 1 & 1 \\\\ 1 & -1 \\end{bmatrix}\\right)',
            verificationTex:
              'AP = \\begin{bmatrix} 2 & 1 \\\\ 1 & 2 \\end{bmatrix}\\begin{bmatrix} 1 & 1 \\\\ 1 & -1 \\end{bmatrix} = \\begin{bmatrix} 3 & 1 \\\\ 3 & -1 \\end{bmatrix} = \\begin{bmatrix} 1 & 1 \\\\ 1 & -1 \\end{bmatrix}\\begin{bmatrix} 3 & 0 \\\\ 0 & 1 \\end{bmatrix} = PD \\;\\checkmark',
          },
          {
            id: 'ws11_p1_c',
            label: 'Liður (c)',
            question:
              'Notið hornalínugeringuna til að reikna $A^5$ og svo $A^5\\mathbf{x}$ fyrir $\\mathbf{x} = (3, 2)^T$.',
            selfCheck: {
              kind: 'text',
              prompt: 'Tékka vigurinn $A^5\\mathbf{x}$:',
              placeholder: 'Sláðu inn vigur, t.d. (x₁, x₂)',
              validate: expectOrderedScalars(
                [608, 607],
                0.05,
                '✓ Hárrétt! $A^5\\mathbf{x} = (608, 607)^T$. Taktu eftir hvað seinni hnitin liggja nálægt hvort öðru vegna eigingildisins $3^5 = 243$.',
                'Ekki alveg — athugaðu að $3^5 = 243$ og $1^5 = 1$, svo $D^5 = \\text{diag}(243, 1)$.'
              ),
            },
            hints: {
              idea: 'Þegar $A = PDP^{-1}$ gildir $A^5 = PD^5 P^{-1}$, sem er miklu fljótlegra en að margfalda $A$ við sjálft sig fjórum sinnum!',
              setup:
                'Reiknaðu fyrst $D^5 = \\begin{bmatrix} 3^5 & 0 \\\\ 0 & 1^5 \\end{bmatrix} = \\begin{bmatrix} 243 & 0 \\\\ 0 & 1 \\end{bmatrix}$, og síðan annaðhvort $A^5 = PD^5 P^{-1}$ eða skrifaðu $\\mathbf{x} = c_1\\mathbf{v}_1 + c_2\\mathbf{v}_2$.',
              checkpoint:
                'Millitékk: $\\frac{243 + 1}{2} = 122$ og $\\frac{243 - 1}{2} = 121$ í fylkinu $A^5$ (eða $\\mathbf{x} = \\frac{5}{2}\\mathbf{v}_1 + \\frac{1}{2}\\mathbf{v}_2$).',
            },
            solutionSteps: [
              'Reiknum $A^5 = P D^5 P^{-1} = \\begin{bmatrix} 1 & 1 \\\\ 1 & -1 \\end{bmatrix}\\begin{bmatrix} 243 & 0 \\\\ 0 & 1 \\end{bmatrix}\\frac{1}{2}\\begin{bmatrix} 1 & 1 \\\\ 1 & -1 \\end{bmatrix} = \\begin{bmatrix} 122 & 121 \\\\ 121 & 122 \\end{bmatrix}$.',
              'Margföldum svo við $\\mathbf{x} = (3, 2)^T$: $A^5\\mathbf{x} = \\begin{bmatrix} 122(3) + 121(2) \\\\ 121(3) + 122(2) \\end{bmatrix} = \\begin{bmatrix} 366 + 242 \\\\ 363 + 244 \\end{bmatrix} = \\begin{bmatrix} 608 \\\\ 607 \\end{bmatrix}$.',
              'Flýtileið með eiginvigrum: $\\mathbf{x} = \\frac{5}{2}\\mathbf{v}_1 + \\frac{1}{2}\\mathbf{v}_2 \\implies A^5\\mathbf{x} = \\frac{5}{2}(243)\\mathbf{v}_1 + \\frac{1}{2}(1)\\mathbf{v}_2 = (608, 607)^T$.',
            ],
            solutionTex:
              'A^5 = \\begin{bmatrix} 122 & 121 \\\\ 121 & 122 \\end{bmatrix}, \\qquad A^5\\mathbf{x} = \\begin{bmatrix} 608 \\\\ 607 \\end{bmatrix}',
            verificationTex:
              '608 - 607 = 1 = 1^5(3 - 2) \\;\\checkmark, \\qquad 608 + 607 = 1215 = 243 \\cdot 5 = 3^5(3 + 2) \\;\\checkmark',
          },
        ],
      },

      // ------------------------------------------
      // WS11 — Dæmi 2
      // ------------------------------------------
      {
        id: 'ws11_p2',
        number: 2,
        pillLabel: 'Dæmi 2',
        title: 'Miðbær & úthverfi (Markov-kerfi)',
        sourceTag: 'Vinnustofa 11 · Dæmi 2',
        statement:
          'Í byrjun búa $10$ þúsund manns í miðbæ og $30$ þúsund í úthverfum. Ár hvert flytja $10\\%$ miðbæjarbúa í úthverfin en $90\\%$ verða áfram; $20\\%$ úthverfabúa flytja í miðbæinn en $80\\%$ verða áfram. Látum $m_n$ vera fjölda í miðbæ og $u_n$ í úthverfum eftir $n$ ár.',
        statementTex: [
          '\\mathbf{x}_0 = \\begin{bmatrix} m_0 \\\\ u_0 \\end{bmatrix} = \\begin{bmatrix} 10 \\\\ 30 \\end{bmatrix}, \\qquad \\mathbf{x}_{n+1} = A\\mathbf{x}_n',
        ],
        visualId: 'ws11_p2',
        visualTitle: 'Þróun íbúafjölda í $n$ ár',
        visualCaption:
          'Dragðu árafjöldann $n$ og sjáðu hvernig $(m_n, u_n)$ færist eftir línunni $m + u = 40$ í átt að langtímajafnvægi.',
        subParts: [
          {
            id: 'ws11_p2_a',
            label: 'Liður (a)',
            question:
              'Finnið $2 \\times 2$ skiptifylkið $A$ þannig að $\\begin{bmatrix} m_{n+1} \\\\ u_{n+1} \\end{bmatrix} = A\\begin{bmatrix} m_n \\\\ u_n \\end{bmatrix}$.',
            selfCheck: {
              kind: 'choice',
              prompt: 'Hvert er rétta skiptifylkið A?',
              options: [
                '$A = \\begin{bmatrix} 0.9 & 0.2 \\\\ 0.1 & 0.8 \\end{bmatrix}$',
                '$A = \\begin{bmatrix} 0.9 & 0.1 \\\\ 0.2 & 0.8 \\end{bmatrix}$',
                '$A = \\begin{bmatrix} 0.1 & 0.8 \\\\ 0.9 & 0.2 \\end{bmatrix}$',
                '$A = \\begin{bmatrix} 0.8 & 0.2 \\\\ 0.1 & 0.9 \\end{bmatrix}$',
              ],
              correctIndex: 0,
              successMsg:
                '✓ Rétt! Hver dálkur í Markov-fylki leggst saman í $1$ ($0.9+0.1=1$ og $0.2+0.8=1$).',
              errorFeedback:
                'Ekki alveg — athugaðu að $m_{n+1} = 0.9 m_n + 0.2 u_n$ fer í fyrstu línu $A$ (ekki bylta!).',
            },
            hints: {
              idea: 'Fyrsta lína lýsir þeim sem enda í miðbænum ($m_{n+1}$), önnur lína þeim sem enda í úthverfum ($u_{n+1}$).',
              setup:
                'Skrifaðu jöfnurnar: $m_{n+1} = 0.9\\,m_n + 0.2\\,u_n$ og $u_{n+1} = 0.1\\,m_n + 0.8\\,u_n$.',
              checkpoint:
                'Millitékk: Summa hvors dálks fyrir sig verður að vera $1.0$ því heildarfólksfjöldinn helst óbreyttur.',
            },
            solutionSteps: [
              'Úr lýsingunni gildir $m_{n+1} = 0.9m_n + 0.2u_n$ og $u_{n+1} = 0.1m_n + 0.8u_n$.',
              'Því er fyrsti dálkurinn $\\begin{bmatrix} 0.9 \\\\ 0.1 \\end{bmatrix}$ (frá miðbæ) og seinni dálkurinn $\\begin{bmatrix} 0.2 \\\\ 0.8 \\end{bmatrix}$ (frá úthverfum).',
            ],
            solutionTex: 'A = \\begin{bmatrix} 0.9 & 0.2 \\\\ 0.1 & 0.8 \\end{bmatrix}',
            verificationTex:
              '0.9 + 0.1 = 1 \\;\\checkmark, \\quad 0.2 + 0.8 = 1 \\;\\checkmark, \\quad A\\begin{bmatrix} 10 \\\\ 30 \\end{bmatrix} = \\begin{bmatrix} 15 \\\\ 25 \\end{bmatrix} \\;(15 + 25 = 40)',
          },
          {
            id: 'ws11_p2_b',
            label: 'Liður (b)',
            question: 'Finnið eigingildi og eiginvigra fylkisins $A$.',
            selfCheck: {
              kind: 'text',
              prompt: 'Tékka eigingildin tvö:',
              placeholder: 'Sláðu inn eigingildi, t.d. a, b',
              validate: expectUnorderedScalars(
                [1, 0.7],
                0.02,
                '✓ Rétt! Eigingildin eru $\\lambda_1 = 1$ og $\\lambda_2 = 0.7$.',
                'Ekki alveg — í Markov-fylki er $\\lambda_1 = 1$ alltaf annað eigingildið og $\\text{tr}(A) = \\lambda_1 + \\lambda_2 = 1.7$!'
              ),
            },
            hints: {
              idea: 'Notaðu kennijöfnuna $\\det(A - \\lambda I) = 0$ (eða sporið $\\text{tr}(A) = 1.7$ og $\\det A = 0.72 - 0.02 = 0.7$).',
              setup:
                'Leystu $(0.9 - \\lambda)(0.8 - \\lambda) - 0.02 = 0$, og finndu síðan kjarnarúm $(A - I)\\mathbf{v}_1 = \\mathbf{0}$ og $(A - 0.7I)\\mathbf{v}_2 = \\mathbf{0}$.',
              checkpoint:
                'Millitékk: Kennijafnan er $\\lambda^2 - 1.7\\lambda + 0.7 = (\\lambda - 1)(\\lambda - 0.7) = 0$.',
            },
            solutionSteps: [
              'Kennijafna: $\\lambda^2 - 1.7\\lambda + 0.7 = (\\lambda - 1)(\\lambda - 0.7) = 0 \\implies \\lambda_1 = 1,\\; \\lambda_2 = 0.7$.',
              'Fyrir $\\lambda_1 = 1$: $(A - I)\\mathbf{v}_1 = \\begin{bmatrix}-0.1 & 0.2\\\\ 0.1 & -0.2\\end{bmatrix}\\mathbf{v}_1 = \\mathbf{0} \\implies \\mathbf{v}_1 = \\begin{bmatrix}2\\\\ 1\\end{bmatrix}$.',
              'Fyrir $\\lambda_2 = 0.7$: $(A - 0.7I)\\mathbf{v}_2 = \\begin{bmatrix}0.2 & 0.2\\\\ 0.1 & 0.1\\end{bmatrix}\\mathbf{v}_2 = \\mathbf{0} \\implies \\mathbf{v}_2 = \\begin{bmatrix}1\\\\ -1\\end{bmatrix}$.',
            ],
            solutionTex:
              '\\lambda_1 = 1,\\; \\mathbf{v}_1 = \\begin{bmatrix} 2 \\\\ 1 \\end{bmatrix}, \\qquad \\lambda_2 = 0.7,\\; \\mathbf{v}_2 = \\begin{bmatrix} 1 \\\\ -1 \\end{bmatrix}',
            verificationTex:
              'A\\begin{bmatrix} 2 \\\\ 1 \\end{bmatrix} = \\begin{bmatrix} 1.8 + 0.2 \\\\ 0.2 + 0.8 \\end{bmatrix} = \\begin{bmatrix} 2 \\\\ 1 \\end{bmatrix} \\;\\checkmark, \\qquad A\\begin{bmatrix} 1 \\\\ -1 \\end{bmatrix} = \\begin{bmatrix} 0.7 \\\\ -0.7 \\end{bmatrix} = 0.7\\begin{bmatrix} 1 \\\\ -1 \\end{bmatrix} \\;\\checkmark',
          },
          {
            id: 'ws11_p2_c',
            label: 'Liður (c)',
            question:
              'Skrifið upphafsástandið $\\mathbf{x}_0 = \\begin{bmatrix} 10 \\\\ 30 \\end{bmatrix}$ sem línulega samantekt $c_1\\mathbf{v}_1 + c_2\\mathbf{v}_2$ þar sem $\\mathbf{v}_1 = (2,1)^T$ og $\\mathbf{v}_2 = (1,-1)^T$.',
            selfCheck: {
              kind: 'text',
              prompt: 'Tékka stuðlana $c_1, c_2$ (má nota almenn brot):',
              placeholder: 't.d. p/q, r/s',
              validate: expectOrderedScalars(
                [40 / 3, -50 / 3],
                0.15,
                '✓ Flott! $c_1 = \\frac{40}{3}$ og $c_2 = -\\frac{50}{3}$.',
                'Ekki alveg — leggðu jöfnurnar $2c_1 + c_2 = 10$ og $c_1 - c_2 = 30$ saman til að eyða $c_2$!'
              ),
            },
            hints: {
              idea: 'Leystu $2 \\times 2$ jöfnuhneppið $c_1\\mathbf{v}_1 + c_2\\mathbf{v}_2 = \\mathbf{x}_0$.',
              setup: 'Settu upp $2c_1 + c_2 = 10$ og $c_1 - c_2 = 30$.',
              checkpoint:
                'Millitékk: Með því að leggja jöfnurnar saman fæst $3c_1 = 40$.',
            },
            solutionSteps: [
              'Leysum $2c_1 + c_2 = 10$ og $c_1 - c_2 = 30$.',
              'Samlagning gefur $3c_1 = 40 \\implies c_1 = \\frac{40}{3}$, og þá er $c_2 = c_1 - 30 = -\\frac{50}{3}$.',
            ],
            solutionTex:
              '\\begin{bmatrix} 10 \\\\ 30 \\end{bmatrix} = \\frac{40}{3}\\begin{bmatrix} 2 \\\\ 1 \\end{bmatrix} - \\frac{50}{3}\\begin{bmatrix} 1 \\\\ -1 \\end{bmatrix}',
            verificationTex:
              '\\frac{40}{3}\\begin{bmatrix} 2 \\\\ 1 \\end{bmatrix} - \\frac{50}{3}\\begin{bmatrix} 1 \\\\ -1 \\end{bmatrix} = \\begin{bmatrix} 30/3 \\\\ 90/3 \\end{bmatrix} = \\begin{bmatrix} 10 \\\\ 30 \\end{bmatrix} \\;\\checkmark',
          },
          {
            id: 'ws11_p2_d',
            label: 'Liður (d)',
            question:
              'Skrifið almenna formúlu fyrir $A^n\\begin{bmatrix} 10 \\\\ 30 \\end{bmatrix}$ og finnið íbúafjöldann í miðbæ og úthverfum (í þúsundum) þegar $n \\to \\infty$.',
            selfCheck: {
              kind: 'text',
              prompt: 'Tékka markgildið (miðbær, úthverfi í þúsundum):',
              placeholder: 't.d. p/q, r/s',
              validate: expectOrderedScalars(
                [80 / 3, 40 / 3],
                0.15,
                '✓ Rétt! Langtímajafnvægið er $\\left(\\frac{80}{3}, \\frac{40}{3}\\right) \\approx (26.7,\\; 13.3)$ þúsund.',
                'Ekki alveg — þar sem $(0.7)^n \\to 0$ lifir aðeins fyrri liðurinn $\\frac{40}{3}\\mathbf{v}_1$!'
              ),
            },
            hints: {
              idea: 'Þegar $A$ verkar $n$ sinnum á línulega samantekt eiginvigra margfaldast hver eiginvigur með $\\lambda_i^n$.',
              setup:
                'Notaðu $A^n\\mathbf{x}_0 = c_1(1)^n\\mathbf{v}_1 + c_2(0.7)^n\\mathbf{v}_2$ og taktu markgildið þegar $n \\to \\infty$ (mundu að $0.7^n \\to 0$).',
              checkpoint:
                'Millitékk: Heildarfjöldinn í markgildinu verður áfram að vera $m_\\infty + u_\\infty = 40$ þúsund.',
            },
            solutionSteps: [
              'Almenn formúla: $A^n\\begin{bmatrix} 10 \\\\ 30 \\end{bmatrix} = \\frac{40}{3}\\begin{bmatrix} 2 \\\\ 1 \\end{bmatrix} - \\frac{50}{3}(0.7)^n\\begin{bmatrix} 1 \\\\ -1 \\end{bmatrix}$.',
              'Þegar $n \\to \\infty$ stefnir $(0.7)^n \\to 0$, svo íbúafjöldinn stefnir á $\\frac{40}{3}\\begin{bmatrix} 2 \\\\ 1 \\end{bmatrix} = \\begin{bmatrix} 80/3 \\\\ 40/3 \\end{bmatrix} \\approx \\begin{bmatrix} 26.67 \\\\ 13.33 \\end{bmatrix}$ þúsund.',
            ],
            solutionTex:
              'A^n\\begin{bmatrix} 10 \\\\ 30 \\end{bmatrix} = \\frac{40}{3}\\begin{bmatrix} 2 \\\\ 1 \\end{bmatrix} - \\frac{50}{3}(0.7)^n\\begin{bmatrix} 1 \\\\ -1 \\end{bmatrix} \\xrightarrow{n\\to\\infty} \\begin{bmatrix} 80/3 \\\\ 40/3 \\end{bmatrix}',
            verificationTex:
              '\\frac{80}{3} + \\frac{40}{3} = 40 \\;\\checkmark, \\qquad A\\begin{bmatrix} 80/3 \\\\ 40/3 \\end{bmatrix} = \\begin{bmatrix} 0.9(80/3) + 0.2(40/3) \\\\ 0.1(80/3) + 0.8(40/3) \\end{bmatrix} = \\begin{bmatrix} 80/3 \\\\ 40/3 \\end{bmatrix} \\;\\checkmark',
          },
        ],
      },

      // ------------------------------------------
      // WS11 — Dæmi 3
      // ------------------------------------------
      {
        id: 'ws11_p3',
        number: 3,
        pillLabel: 'Dæmi 3',
        title: 'Speglun í margliðurúminu $\\mathbb{P}_3$',
        sourceTag: 'Vinnustofa 11 · Dæmi 3',
        statement:
          'Skoðum vörpunina $T: \\mathbb{P}_3 \\to \\mathbb{P}_3$ sem skilgreind er með $(Tp)(x) = p(-x)$. Sýnið að $T$ sé línuleg, finnið fylki $T$ m.t.t. staðalgrunnsins $\\mathcal{B} = \\{1, x, x^2, x^3\\}$, eigingildi hennar og eiginrúm.',
        statementTex: ['(Tp)(x) = p(-x), \\qquad \\mathcal{B} = \\{1, x, x^2, x^3\\}'],
        visualId: 'ws11_p3',
        visualTitle: 'Speglun um $y$-ás: $p(x)$ gegn $p(-x)$',
        visualCaption:
          'Skiptu milli jafnstæðrar ($p(-x)=p(x)$), oddstæðrar ($p(-x)=-p(x)$) og blandaðrar margliðu.',
        subParts: [
          {
            id: 'ws11_p3_a',
            label: 'Liður (a)',
            question:
              'Sýnið að $T$ sé línuleg og finnið hornalínustökin fjögur í fylkinu $[T]_{\\mathcal{B}}$ (í röðinni $1, x, x^2, x^3$).',
            selfCheck: {
              kind: 'text',
              prompt: 'Tékka hornalínustök $[T]_{\\mathcal{B}}$ (fjórar tölur í röð):',
              placeholder: 'Sláðu inn 4 tölur, t.d. d₁, d₂, d₃, d₄',
              validate: expectOrderedScalars(
                [1, -1, 1, -1],
                0.05,
                '✓ Rétt! $[T]_{\\mathcal{B}} = \\text{diag}(1, -1, 1, -1)$ vegna þess að $T(x^k) = (-x)^k = (-1)^k x^k$.',
                'Ekki alveg — reiknaðu $T(1), T(x), T(x^2), T(x^3)$ og skrifaðu útkomuna í grunninum $\\{1, x, x^2, x^3\\}$.'
              ),
            },
            hints: {
              idea: 'Til að finna $j$-ta dálk $[T]_{\\mathcal{B}}$ beitirðu $T$ á $j$-ta grunnvigursins og tekur $\\mathcal{B}$-hnit útkomunnar.',
              setup:
                'Sannreyndu fyrst $T(p+q)(x) = (p+q)(-x) = p(-x)+q(-x)$ og $T(cp)(x) = c\\,p(-x)$. Reiknaðu svo $T(1), T(x), T(x^2), T(x^3)$.',
              checkpoint:
                'Millitékk: $(-x)^2 = +x^2$ en $(-x)^3 = -x^3$. Fylkið er því hornalínufylki!',
            },
            solutionSteps: [
              'Línuleiki: $T(ap + bq)(x) = (ap + bq)(-x) = a\\,p(-x) + b\\,q(-x) = a(Tp)(x) + b(Tq)(x)$.',
              'Áhrif á grunninn: $T(1) = 1$, $T(x) = -x$, $T(x^2) = x^2$, $T(x^3) = -x^3$.',
            ],
            solutionTex:
              '[T]_{\\mathcal{B}} = \\begin{bmatrix} 1 & 0 & 0 & 0 \\\\ 0 & -1 & 0 & 0 \\\\ 0 & 0 & 1 & 0 \\\\ 0 & 0 & 0 & -1 \\end{bmatrix}',
            verificationTex:
              '[T]_{\\mathcal{B}}^2 = I_4 \\;\\;(\\text{því tvöföld speglun } p(-(-x)) = p(x) \\text{ gefur upphafsmargliðuna}) \\;\\checkmark',
          },
          {
            id: 'ws11_p3_b',
            label: 'Liður (b)',
            question:
              'Hver eru eigingildi $T$ og hvernig lýsum við eiginvigrunum með orðum?',
            selfCheck: {
              kind: 'text',
              prompt: 'Tékka ólíku eigingildin:',
              placeholder: 'Sláðu inn eigingildi, t.d. a, b',
              validate: expectUnorderedScalars(
                [1, -1],
                0.05,
                '✓ Rétt! Eigingildin eru $\\lambda = 1$ (jafnstæðar margliður) og $\\lambda = -1$ (oddstæðar margliður).',
                'Ekki alveg — þar sem $[T]_{\\mathcal{B}}$ er hornalínufylki eru eigingildin einfaldlega ólíku stökin á hornalínunni.'
              ),
            },
            hints: {
              idea: 'Eigingildi hornalínufylkis standa beint á hornalínunni.',
              setup:
                'Skilgreiningin $Tp = \\lambda p$ þýðir $p(-x) = \\lambda p(x)$ fyrir öll $x$. Skoðaðu tilfellin $\\lambda = 1$ og $\\lambda = -1$.',
              checkpoint:
                'Millitékk: Margliða sem uppfyllir $p(-x) = p(x)$ kallast *jafnstæð*, en $p(-x) = -p(x)$ kallast *oddstæð*.',
            },
            solutionSteps: [
              'Úr hornalínufylkinu lesum við beint eigingildin $\\lambda = 1$ og $\\lambda = -1$.',
              'Eiginvigrar fyrir $\\lambda = 1$ eru allar ónúll **jafnstæðar margliður** ($p(-x) = p(x)$), en fyrir $\\lambda = -1$ allar ónúll **oddstæðar margliður** ($p(-x) = -p(x)$).',
            ],
            solutionTex:
              'Tp = 1\\cdot p \\iff p(-x) = p(x), \\qquad Tp = -1\\cdot p \\iff p(-x) = -p(x)',
            verificationTex:
              '\\det([T]_{\\mathcal{B}} - \\lambda I) = (1 - \\lambda)^2(-1 - \\lambda)^2 = 0 \\iff \\lambda \\in \\{1, -1\\} \\;\\checkmark',
          },
          {
            id: 'ws11_p3_c',
            label: 'Liður (c)',
            question:
              'Finnið grunna og víddir eiginrúmanna $\\dim E(1)$ og $\\dim E(-1)$.',
            selfCheck: {
              kind: 'text',
              prompt: 'Tékka víddirnar $\\dim E(1),\\; \\dim E(-1)$:',
              placeholder: 'Sláðu inn tvær heiltölur, t.d. m, k',
              validate: expectOrderedScalars(
                [2, 2],
                0.05,
                '✓ Rétt! $\\dim E(1) = 2$ (grunnur $\\{1, x^2\\}$) og $\\dim E(-1) = 2$ (grunnur $\\{x, x^3\\}$).',
                'Ekki alveg — teldu hversu mörg $1$ og hversu mörg $-1$ eru á hornalínu $[T]_{\\mathcal{B}}$!'
              ),
            },
            hints: {
              idea: 'Skoðaðu hvaða grunnstök úr $\\{1, x, x^2, x^3\\}$ halda formerki og hver skipta um formerki.',
              setup:
                'Fyrir $p(x) = a_0 + a_1 x + a_2 x^2 + a_3 x^3$ krefst $p(-x) = p(x)$ að $a_1 = a_3 = 0$, en $p(-x) = -p(x)$ krefst að $a_0 = a_2 = 0$.',
              checkpoint: 'Millitékk: Summa víddanna hlýtur að vera $\\dim \\mathbb{P}_3 = 4$.',
            },
            solutionSteps: [
              '$E(1) = \\{a_0 + a_2 x^2\\} = \\text{Span}\\{1, x^2\\}$, svo $\\dim E(1) = 2$.',
              '$E(-1) = \\{a_1 x + a_3 x^3\\} = \\text{Span}\\{x, x^3\\}$, svo $\\dim E(-1) = 2$.',
            ],
            solutionTex:
              'E(1) = \\text{Span}\\{1, x^2\\}, \\qquad E(-1) = \\text{Span}\\{x, x^3\\}',
            verificationTex:
              '\\dim E(1) + \\dim E(-1) = 2 + 2 = 4 = \\dim \\mathbb{P}_3 \\;\\checkmark',
          },
        ],
      },

      // ------------------------------------------
      // WS11 — Dæmi 4
      // ------------------------------------------
      {
        id: 'ws11_p4',
        number: 4,
        pillLabel: 'Dæmi 4',
        title: 'Reikningur með tvinntölum',
        sourceTag: 'Vinnustofa 11 · Dæmi 4',
        statement:
          'Látum $z = 1 + 2i$, $u = 1 - i$, $v = 3 + i$ og $w = -2 - i$. Finnið raun- og þverhluta þeirra og reiknið $z + u - v$, $3w + 2z$, $zu$, $|w| + |u|$ og $|w + u|$.',
        statementTex: ['z = 1+2i, \\quad u = 1-i, \\quad v = 3+i, \\quad w = -2-i'],
        visualId: 'ws11_p4',
        visualTitle: 'Tvinntölusléttan & þríhyrningsójafnan',
        visualCaption:
          'Kveiktu á þríhyrningsójöfnunni til að sjá hvers vegna $|w + u| \\le |w| + |u|$ gildir rúmfræðilega.',
        subParts: [
          {
            id: 'ws11_p4_a',
            label: 'Liður (a)',
            question:
              'Skrifið upp $\\text{Re}$ og $\\text{Im}$ fyrir hverja tölu og reiknið $z + u - v$ (og $3w + 2z$).',
            selfCheck: {
              kind: 'text',
              prompt: 'Tékka útkomuna $z + u - v$:',
              placeholder: 'Sláðu inn tölu eða tvinntölu, t.d. a + bi',
              validate: expectComplexValue(
                -1,
                0,
                '✓ Rétt! $z + u - v = -1$ (þverhlutarnir $2i - i - i = 0$ styttast út!).',
                'Ekki alveg — leggðu saman raunhluta $(1 + 1 - 3)$ og þverhluta $(2 - 1 - 1)i$ hvorn í sínu lagi.'
              ),
            },
            hints: {
              idea: 'Samlagning og frádráttur tvinntalna fer fram lið fyrir lið (raunhlutar saman, þverhlutar saman).',
              setup:
                '$z + u - v = (1 + 1 - 3) + (2 - 1 - 1)i$ og $3w + 2z = 3(-2 - i) + 2(1 + 2i)$.',
              checkpoint: 'Millitékk: Í $3w + 2z$ fæst $-4 + i$.',
            },
            solutionSteps: [
              'Raun- og þverhlutar: $\\text{Re } z = 1,\\; \\text{Im } z = 2$; $\\text{Re } u = 1,\\; \\text{Im } u = -1$; $\\text{Re } v = 3,\\; \\text{Im } v = 1$; $\\text{Re } w = -2,\\; \\text{Im } w = -1$.',
              '$z + u - v = (1 + 1 - 3) + (2 - 1 - 1)i = -1$.',
              '$3w + 2z = (-6 - 3i) + (2 + 4i) = -4 + i$.',
            ],
            solutionTex: 'z + u - v = -1, \\qquad 3w + 2z = -4 + i',
            verificationTex: '(-1) + v = 2 + i = z + u \\;\\checkmark',
          },
          {
            id: 'ws11_p4_b',
            label: 'Liður (b)',
            question: 'Reiknið margfeldið $zu$.',
            selfCheck: {
              kind: 'text',
              prompt: 'Tékka margfeldið $zu$:',
              placeholder: 'Sláðu inn tvinntölu, t.d. a + bi',
              validate: expectComplexValue(
                3,
                1,
                '✓ Hárrétt! $zu = 3 + i$.',
                'Ekki alveg — mundu að $i^2 = -1$, svo $-2i^2 = +2$!'
              ),
            },
            hints: {
              idea: 'Margfaldaðu svigana eins og venjulegar tölur og notaðu svo $i^2 = -1$.',
              setup: '$zu = (1 + 2i)(1 - i) = 1 - i + 2i - 2i^2$.',
              checkpoint: 'Millitékk: Raunhlutinn verður $1 + 2 = 3$.',
            },
            solutionSteps: [
              '$zu = (1 + 2i)(1 - i) = 1 - i + 2i - 2i^2 = 1 + i + 2 = 3 + i$.',
            ],
            solutionTex: 'zu = (1 + 2i)(1 - i) = 3 + i',
            verificationTex:
              '|zu| = \\sqrt{3^2 + 1^2} = \\sqrt{10} = \\sqrt{5}\\cdot\\sqrt{2} = |z|\\,|u| \\;\\checkmark',
          },
          {
            id: 'ws11_p4_c',
            label: 'Liður (c)',
            question:
              'Reiknið $|w + u|$ og berið saman við $|w| + |u|$ (þríhyrningsójafnan).',
            selfCheck: {
              kind: 'text',
              prompt: 'Tékka $|w + u|$ (má nota sqrt(k) eða tugabrot):',
              placeholder: 'Sláðu inn tölu, t.d. sqrt(k)',
              validate: expectOrderedScalars(
                [Math.sqrt(5)],
                0.05,
                '✓ Rétt! $|w + u| = \\sqrt{5} \\approx 2.24$, sem er minna en $|w| + |u| = \\sqrt{5} + \\sqrt{2} \\approx 3.65$.',
                'Ekki alveg — reiknaðu fyrst $w + u = (-2-i) + (1-i) = -1 - 2i$, og taktu svo tölugildið $\\sqrt{a^2 + b^2}$.'
              ),
            },
            hints: {
              idea: 'Tölugildi (norm) tvinntölu $a + bi$ er fjarlægð hennar frá núllpunkti: $|a + bi| = \\sqrt{a^2 + b^2}$.',
              setup:
                'Reiknaðu $w + u = -1 - 2i$ áður en þú tekur tölugildið, og reiknaðu svo $|w| = \\sqrt{(-2)^2+(-1)^2}$ og $|u| = \\sqrt{1^2+(-1)^2}$.',
              checkpoint:
                'Millitékk: $|w| + |u| = \\sqrt{5} + \\sqrt{2} \\approx 3.65$.',
            },
            solutionSteps: [
              '$w + u = (-2 - i) + (1 - i) = -1 - 2i$, svo $|w + u| = \\sqrt{(-1)^2 + (-2)^2} = \\sqrt{5} \\approx 2.24$.',
              '$|w| + |u| = \\sqrt{5} + \\sqrt{2} \\approx 2.24 + 1.41 = 3.65 > \\sqrt{5} = |w + u|$.',
            ],
            solutionTex:
              '|w + u| = \\sqrt{5} < \\sqrt{5} + \\sqrt{2} = |w| + |u|',
            verificationTex:
              '|w+u|^2 = (-1)^2 + (-2)^2 = 5 \\le (\\sqrt{5} + \\sqrt{2})^2 \\;\\checkmark',
          },
        ],
      },

      // ------------------------------------------
      // WS11 — Dæmi 5
      // ------------------------------------------
      {
        id: 'ws11_p5',
        number: 5,
        pillLabel: 'Dæmi 5',
        title: 'Andhverfa tvinntölu ($1/z$) og deiling',
        sourceTag: 'Vinnustofa 11 · Dæmi 5',
        statement:
          'Látum $z = x + iy \\neq 0$. Leiðið út formúluna $1/z = \\frac{x - iy}{x^2 + y^2}$, og reiknið $1/u$, $1/v$ og $v/u$ fyrir $u = 2 + 3i$ og $v = 1 - 5i$.',
        statementTex: ['u = 2 + 3i, \\qquad v = 1 - 5i'],
        visualId: 'ws11_p5',
        visualTitle: 'Samok $\\bar{u}$ og andhverfa $1/u$',
        visualCaption:
          'Sjáðu hvernig $1/u = \\bar{u}/|u|^2$ speglast um raunásinn og þjappast inn fyrir einingarhringinn.',
        subParts: [
          {
            id: 'ws11_p5_a',
            label: 'Liður (a)',
            question:
              'Margfaldið teljara og nefnara í $\\frac{1}{x+iy}$ með samokinu $x - iy$ til að leiða út formúluna, og finnið nefnarana $|u|^2$ í $1/u$ og $|v|^2$ í $1/v$.',
            selfCheck: {
              kind: 'text',
              prompt: 'Tékka nefnarana $|u|^2,\\; |v|^2$:',
              placeholder: 'Sláðu inn tvær tölur, t.d. m, n',
              validate: expectOrderedScalars(
                [13, 26],
                0.05,
                '✓ Rétt! $|u|^2 = 2^2 + 3^2 = 13$ og $|v|^2 = 1^2 + (-5)^2 = 26$, svo $1/u = \\frac{2 - 3i}{13}$ og $1/v = \\frac{1 + 5i}{26}$.',
                'Ekki alveg — mundu að $(x + iy)(x - iy) = x^2 + y^2$ (plús, ekki mínus!).'
              ),
            },
            hints: {
              idea: 'Til að losna við $i$ úr nefnara margföldum við ofan og neðan með samoki nefnarans.',
              setup:
                '$\\frac{1}{x + iy} = \\frac{x - iy}{(x + iy)(x - iy)} = \\frac{x - iy}{x^2 - (iy)^2}$.',
              checkpoint:
                'Millitékk: $2^2 + 3^2 = 4 + 9 = 13$ fyrir $u$.',
            },
            solutionSteps: [
              'Útleiðsla: $\\frac{1}{x + iy} \\cdot \\frac{x - iy}{x - iy} = \\frac{x - iy}{x^2 + y^2}$.',
              '$1/u = \\frac{2 - 3i}{2^2 + 3^2} = \\frac{2}{13} - \\frac{3}{13}i$ og $1/v = \\frac{1 + 5i}{1^2 + (-5)^2} = \\frac{1}{26} + \\frac{5}{26}i$.',
            ],
            solutionTex:
              '\\frac{1}{u} = \\frac{2 - 3i}{13}, \\qquad \\frac{1}{v} = \\frac{1 + 5i}{26}',
            verificationTex:
              'u \\cdot \\frac{2 - 3i}{13} = \\frac{(2+3i)(2-3i)}{13} = \\frac{4 + 9}{13} = 1 \\;\\checkmark',
          },
          {
            id: 'ws11_p5_b',
            label: 'Liður (b)',
            question: 'Reiknið kvótann $\\frac{v}{u} = \\frac{1 - 5i}{2 + 3i}$ á forminu $a + bi$.',
            selfCheck: {
              kind: 'text',
              prompt: 'Tékka kvótann $v/u$:',
              placeholder: 'Sláðu inn tvinntölu, t.d. a + bi',
              validate: expectComplexValue(
                -1,
                -1,
                '✓ Hárrétt! $\\frac{v}{u} = -1 - i$.',
                'Ekki alveg — margfaldaðu teljara og nefnara með $\\bar{u} = 2 - 3i$ og deildu með $13$!'
              ),
            },
            hints: {
              idea: 'Margfaldaðu teljarann $v = 1 - 5i$ við samok nefnarans $\\bar{u} = 2 - 3i$ og deildu með $|u|^2 = 13$.',
              setup:
                '$\\frac{1 - 5i}{2 + 3i} = \\frac{(1 - 5i)(2 - 3i)}{13} = \\frac{2 - 3i - 10i + 15i^2}{13}$.',
              checkpoint:
                'Millitékk: Teljarinn verður $(2 - 15) + (-3 - 10)i = -13 - 13i$.',
            },
            solutionSteps: [
              '$\\frac{v}{u} = \\frac{(1 - 5i)(2 - 3i)}{2^2 + 3^2} = \\frac{2 - 3i - 10i - 15}{13} = \\frac{-13 - 13i}{13} = -1 - i$.',
            ],
            solutionTex: '\\frac{v}{u} = \\frac{-13 - 13i}{13} = -1 - i',
            verificationTex:
              '(-1 - i)(2 + 3i) = -2 - 3i - 2i + 3 = 1 - 5i = v \\;\\checkmark',
          },
        ],
      },

      // ------------------------------------------
      // WS11 — Bónus Dæmi 6 (Fibonacci)
      // ------------------------------------------
      {
        id: 'ws11_p6',
        number: 6,
        pillLabel: 'Bónus · Fibonacci',
        title: 'Bónus: Fibonacci-runan og gullinsniðið',
        sourceTag: 'Vinnustofa 11 · Dæmi 6 (Bónus)',
        isBonus: true,
        statement:
          'Fibonacci-runan uppfyllir $F_{n+1} = F_n + F_{n-1}$ með $F_0 = 0, F_1 = 1$. Í fylkjaformi er $\\begin{bmatrix} F_{n+1} \\\\ F_n \\end{bmatrix} = \\begin{bmatrix} 1 & 1 \\\\ 1 & 0 \\end{bmatrix}\\begin{bmatrix} F_n \\\\ F_{n-1} \\end{bmatrix}$. Finnið eigingildi fylkisins.',
        statementTex: [
          'A = \\begin{bmatrix} 1 & 1 \\\\ 1 & 0 \\end{bmatrix}, \\qquad F_{n+1} = F_n + F_{n-1}',
        ],
        visualId: 'ws11_p6',
        visualTitle: 'Fibonacci-vigrar stefna að gullinsniðinu',
        visualCaption:
          'Vigrarnir $(F_{n+1}, F_n)$ hallast ört að ríkjandi eiginlínunni þegar $n$ stækkar.',
        subParts: [
          {
            id: 'ws11_p6_a',
            label: 'Bónusliður',
            question:
              'Hver er kennijafnan fyrir Fibonacci-fylkið $A = \\begin{bmatrix} 1 & 1 \\\\ 1 & 0 \\end{bmatrix}$ og hver eru eigingildin?',
            selfCheck: {
              kind: 'choice',
              prompt: 'Veldu rétta kennijöfnu og eigingildi:',
              options: [
                '$\\lambda^2 - \\lambda - 1 = 0 \\implies \\lambda = \\frac{1 \\pm \\sqrt{5}}{2}$',
                '$\\lambda^2 + \\lambda - 1 = 0 \\implies \\lambda = \\frac{-1 \\pm \\sqrt{5}}{2}$',
                '$\\lambda^2 - \\lambda + 1 = 0 \\implies \\lambda = \\frac{1 \\pm i\\sqrt{3}}{2}$',
                '$\\lambda^2 - 1 = 0 \\implies \\lambda = \\pm 1$',
              ],
              correctIndex: 0,
              successMsg:
                '✓ Rétt! Gullinsniðið $\\varphi = \\frac{1+\\sqrt{5}}{2}$ er ríkjandi eigingildi Fibonacci-fylkisins!',
              errorFeedback:
                'Ekki alveg — reiknaðu $\\det\\begin{bmatrix} 1-\\lambda & 1 \\\\ 1 & -\\lambda \\end{bmatrix} = (1-\\lambda)(-\\lambda) - 1$.',
            },
            hints: {
              idea: 'Reiknaðu $\\det(A - \\lambda I) = 0$ og notaðu lausnarformúlu annars stigs jöfnu.',
              setup: '$(1 - \\lambda)(-\\lambda) - 1 = \\lambda^2 - \\lambda - 1 = 0$.',
              checkpoint:
                'Millitékk: Aðgreinirinn er $(-1)^2 - 4(1)(-1) = 5$, sem gefur $\\sqrt{5}$.',
            },
            solutionSteps: [
              '$\\det(A - \\lambda I) = \\lambda^2 - \\lambda - 1 = 0 \\implies \\lambda_{1,2} = \\frac{1 \\pm \\sqrt{5}}{2}$.',
              'Þar sem $|\\lambda_2| = |\\frac{1-\\sqrt{5}}{2}| \\approx 0.618 < 1$, ræður $\\lambda_1 = \\varphi$ langtímahegðuninni.',
            ],
            solutionTex:
              '\\varphi = \\frac{1 + \\sqrt{5}}{2}, \\qquad \\psi = \\frac{1 - \\sqrt{5}}{2}',
            verificationTex:
              '\\varphi + \\psi = 1 = \\text{tr}(A) \\;\\checkmark, \\qquad \\varphi\\psi = \\frac{1 - 5}{4} = -1 = \\det(A) \\;\\checkmark',
          },
        ],
      },
    ],
  },

  // ==========================================
  // VINNUSTOFA 12
  // ==========================================
  {
    id: 'ws12',
    number: 12,
    title: 'Vinnustofa 12',
    shortTitle: 'Vinnustofa 12',
    subtitle: 'Tvinneigingildi, innfeldi & hornréttleiki',
    description:
      'Gagnvirk leiðsögn við öll 7 dæmin í Vinnustofu 12: tvinneigingildi og raunveruleg snúnings-teygjuframsetning, blokk-fylki, innfeldi, þríhyrningar, hlutrúmsgildrur og $\\text{Nul } A = (\\text{Row } A)^\\perp$.',
    problems: [
      // ------------------------------------------
      // WS12 — Dæmi 1
      // ------------------------------------------
      {
        id: 'ws12_p1',
        number: 1,
        pillLabel: 'Dæmi 1',
        title: 'Tvinneigingildi & snúnings-teygjuframsetning',
        sourceTag: 'Vinnustofa 12 · Dæmi 1',
        statement:
          'Látum $A = \\begin{bmatrix} 1 & 2 \\\\ -1 & 3 \\end{bmatrix}$. Finnið tvinneigingildi og tvinneiginvigra $A$, reiknið $\\det A$ út frá eigingildunum og setjið $A$ á staðlaða snúnings-teygjuformið $A = P\\begin{bmatrix} a & b \\\\ -b & a \\end{bmatrix}P^{-1}$.',
        statementTex: ['A = \\begin{bmatrix} 1 & 2 \\\\ -1 & 3 \\end{bmatrix}'],
        visualId: 'ws12_p1',
        visualTitle: 'Spírall $A^k\\mathbf{x}_0$ út frá tvinneigingildum',
        visualCaption:
          'Renndu $k$ til að sjá hvernig $A^k\\mathbf{x}_0$ snýst og teygist út í spíral vegna tvinneigingilda fylkisins.',
        subParts: [
          {
            id: 'ws12_p1_a',
            label: 'Liður (a)',
            question: 'Finnið eigingildi og tvinneiginvigra fylkisins $A$.',
            selfCheck: {
              kind: 'text',
              prompt: 'Tékka tvinneigingildin:',
              placeholder: 'Sláðu inn tvinntölur, t.d. a + bi, a - bi',
              validate: expectComplexConjugatePair(
                2,
                1,
                '✓ Rétt! Eigingildin eru $\\lambda = 2 \\pm i$ (og samsvarandi eiginvigrar t.d. $(1-i, 1)^T$ og $(1+i, 1)^T$).',
                'Ekki alveg — athugaðu kennijöfnuna $\\lambda^2 - 4\\lambda + 5 = 0$ með lausnarformúlunni.'
              ),
            },
            hints: {
              idea: 'Reiknaðu kennimargliðuna $\\det(A - \\lambda I) = 0$. Þegar aðgreinirinn er neikvæður fást samoka tvinneigingildi $a \\pm bi$.',
              setup:
                '$(1 - \\lambda)(3 - \\lambda) - (-2) = \\lambda^2 - 4\\lambda + 5 = 0$, og leystu svo $(A - (2+i)I)\\mathbf{v} = \\mathbf{0}$.',
              checkpoint:
                'Millitékk: $\\lambda = \\frac{4 \\pm \\sqrt{16 - 20}}{2} = 2 \\pm i$. Í seinni línu $(A - (2+i)I)$ stendur $[-1 \\;\\; 1-i]\\mathbf{v} = 0$.',
            },
            solutionSteps: [
              'Kennijafna: $\\lambda^2 - 4\\lambda + 5 = 0 \\implies \\lambda_{1,2} = 2 \\pm i$.',
              'Fyrir $\\lambda_1 = 2 + i$: $A - (2+i)I = \\begin{bmatrix}-1-i & 2\\\\ -1 & 1-i\\end{bmatrix}$, önnur lína gefur $-v_1 + (1-i)v_2 = 0 \\implies \\mathbf{v}_1 = \\begin{bmatrix}1 - i\\\\ 1\\end{bmatrix}$.',
              'Fyrir $\\lambda_2 = 2 - i$ fæst samokið $\\mathbf{v}_2 = \\bar{\\mathbf{v}}_1 = \\begin{bmatrix}1 + i\\\\ 1\\end{bmatrix}$.',
            ],
            solutionTex:
              '\\lambda_{1,2} = 2 \\pm i, \\qquad \\mathbf{v}_1 = \\begin{bmatrix} 1 - i \\\\ 1 \\end{bmatrix}, \\quad \\mathbf{v}_2 = \\begin{bmatrix} 1 + i \\\\ 1 \\end{bmatrix}',
            verificationTex:
              'A\\mathbf{v}_1 = \\begin{bmatrix} (1-i)+2 \\\\ -(1-i)+3 \\end{bmatrix} = \\begin{bmatrix} 3-i \\\\ 2+i \\end{bmatrix} = (2+i)\\begin{bmatrix} 1-i \\\\ 1 \\end{bmatrix} \\;\\checkmark',
          },
          {
            id: 'ws12_p1_b',
            label: 'Liður (b)',
            question: 'Reiknið ákveðuna $\\det A$ út frá eigingildunum.',
            selfCheck: {
              kind: 'text',
              prompt: 'Tékka ákveðuna $\\det A$:',
              placeholder: 'Sláðu inn tölu, t.d. k',
              validate: expectOrderedScalars(
                [5],
                0.05,
                '✓ Rétt! $\\det A = (2+i)(2-i) = 4 + 1 = 5$.',
                'Ekki alveg — margfaldaðu eigingildin tvö saman: $(2+i)(2-i) = 2^2 + 1^2$.'
              ),
            },
            hints: {
              idea: 'Ákveða fylkis er alltaf jöfn margfeldi allra eigingilda þess (þ.m.t. tvinneigingilda).',
              setup: '$\\det A = \\lambda_1 \\lambda_2 = (2 + i)(2 - i)$.',
              checkpoint: 'Millitékk: $(a+bi)(a-bi) = a^2 + b^2$.',
            },
            solutionSteps: [
              '$\\det A = (2+i)(2-i) = 4 - i^2 = 5$, sem stemmir við $(1)(3) - (2)(-1) = 5$.',
            ],
            solutionTex: '\\det A = (2 + i)(2 - i) = 5',
            verificationTex: '1\\cdot 3 - 2\\cdot(-1) = 3 + 2 = 5 \\;\\checkmark',
          },
          {
            id: 'ws12_p1_c',
            label: 'Liður (c)',
            question:
              'Finnið $\\text{Re}\\,\\mathbf{v}_1$, $\\text{Im}\\,\\mathbf{v}_1$, $\\bar{\\mathbf{v}}_1$ og fylkið $P = [\\text{Re}\\,\\mathbf{v}_1 \\;\\; \\text{Im}\\,\\mathbf{v}_1]$ þannig að $A = P\\begin{bmatrix} a & b \\\\ -b & a \\end{bmatrix}P^{-1}$.',
            selfCheck: {
              kind: 'choice',
              prompt: 'Hvert par (P, C) gildir fyrir $A = P C P^{-1}$?',
              options: [
                '$P = \\begin{bmatrix} 1 & -1 \\\\ 1 & 0 \\end{bmatrix}, \\quad C = \\begin{bmatrix} 2 & 1 \\\\ -1 & 2 \\end{bmatrix}$',
                '$P = \\begin{bmatrix} 1 & 1 \\\\ -1 & 0 \\end{bmatrix}, \\quad C = \\begin{bmatrix} 2 & -1 \\\\ 1 & 2 \\end{bmatrix}$',
                '$P = \\begin{bmatrix} 1 & -1 \\\\ 0 & 1 \\end{bmatrix}, \\quad C = \\begin{bmatrix} 2 & 1 \\\\ -1 & 2 \\end{bmatrix}$',
                '$P = \\begin{bmatrix} 1 & -1 \\\\ 1 & 0 \\end{bmatrix}, \\quad C = \\begin{bmatrix} 1 & 2 \\\\ -2 & 1 \\end{bmatrix}$',
              ],
              correctIndex: 0,
              successMsg:
                '✓ Rétt! Fyrir $\\lambda = a + bi = 2 + 1i$ og $\\mathbf{v}_1 = (1,1)^T + i(-1,0)^T$ fæst $P = [\\text{Re}\\,\\mathbf{v}_1 \\;\\; \\text{Im}\\,\\mathbf{v}_1]$ og $C = \\begin{bmatrix} a & b \\\\ -b & a \\end{bmatrix}$.',
              errorFeedback:
                'Ekki alveg — athugaðu $\\text{Re}\\,\\mathbf{v}_1 = (1, 1)^T$, $\\text{Im}\\,\\mathbf{v}_1 = (-1, 0)^T$ og að $b$ fer í efra hægra hornið á $C$!',
            },
            hints: {
              idea: 'Skiptu $\\mathbf{v}_1 = \\begin{bmatrix} 1 - i \\\\ 1 \\end{bmatrix}$ í raun- og þvervigur: $\\mathbf{v}_1 = \\text{Re}\\,\\mathbf{v}_1 + i\\,\\text{Im}\\,\\mathbf{v}_1$.',
              setup:
                'Samkvæmt setningu kafla 5.5 gefur $P = [\\text{Re}\\,\\mathbf{v}_1 \\;\\; \\text{Im}\\,\\mathbf{v}_1]$ jöfnuna $A = P\\begin{bmatrix} a & b \\\\ -b & a \\end{bmatrix}P^{-1}$ þar sem $\\lambda = a + bi = 2 + i$.',
              checkpoint:
                'Millitékk: Athugaðu á prófi hvort $AP = PC$ gangi upp!',
            },
            solutionSteps: [
              '$\\text{Re}\\,\\mathbf{v}_1 = \\begin{bmatrix} 1 \\\\ 1 \\end{bmatrix}$, $\\text{Im}\\,\\mathbf{v}_1 = \\begin{bmatrix} -1 \\\\ 0 \\end{bmatrix}$ og $\\bar{\\mathbf{v}}_1 = \\begin{bmatrix} 1 + i \\\\ 1 \\end{bmatrix}$.',
              'Setjum $P = \\begin{bmatrix} 1 & -1 \\\\ 1 & 0 \\end{bmatrix}$ og $C = \\begin{bmatrix} 2 & 1 \\\\ -1 & 2 \\end{bmatrix}$, þá gildir $A = PCP^{-1}$.',
            ],
            solutionTex:
              'P = \\begin{bmatrix} 1 & -1 \\\\ 1 & 0 \\end{bmatrix}, \\qquad C = \\begin{bmatrix} 2 & 1 \\\\ -1 & 2 \\end{bmatrix}',
            verificationTex:
              'AP = \\begin{bmatrix} 3 & -1 \\\\ 2 & 1 \\end{bmatrix} = \\begin{bmatrix} 1 & -1 \\\\ 1 & 0 \\end{bmatrix}\\begin{bmatrix} 2 & 1 \\\\ -1 & 2 \\end{bmatrix} = PC \\;\\checkmark',
          },
        ],
      },

      // ------------------------------------------
      // WS12 — Dæmi 2
      // ------------------------------------------
      {
        id: 'ws12_p2',
        number: 2,
        pillLabel: 'Dæmi 2',
        title: 'Eigingildi, margfeldni, ákveða & andhverfanleiki',
        sourceTag: 'Vinnustofa 12 · Dæmi 2',
        statement:
          'Finnið eigingildi (ásamt algebrulegri margfeldni), ákveður og kannið andhverfanleika fylkjanna fjögurra með því að nýta blokk-þríhyrningsform og línuhæði:',
        statementTex: [
          'A = \\begin{bmatrix} 3 & 1 & -1 \\\\ 1 & 3 & -1 \\\\ 0 & 0 & 2 \\end{bmatrix}, \\; B = \\begin{bmatrix} 2 & 0 & 0 \\\\ 4 & 2 & 0 \\\\ -1 & 3 & 5 \\end{bmatrix}, \\; C = \\begin{bmatrix} 1 & 2 & 3 \\\\ 2 & 4 & 6 \\\\ 1 & 1 & 1 \\end{bmatrix}, \\; D = \\begin{bmatrix} 1 & i & 3 \\\\ i & 1 & -2i \\\\ 0 & 0 & 2+i \\end{bmatrix}',
        ],
        visualId: 'ws12_p2',
        visualTitle: 'Blokk-þríhyrningsform gegn línuhæði',
        visualCaption:
          'Skoðaðu $2\\times 2$ + $1\\times 1$ hornalínublokkir í $A$ og $D$, eða snúðu 3D línunum í $C$ sem falla í eina sléttu.',
        subParts: [
          {
            id: 'ws12_p2_a',
            label: 'Liður (a)',
            question:
              'Finnið eigingildi með margfeldni fyrir $A$ og $B$, og reiknið ákveðuna $\\det A$.',
            selfCheck: {
              kind: 'text',
              prompt: 'Tékka ákveðuna $\\det A$:',
              placeholder: 'Sláðu inn tölu, t.d. k',
              validate: expectOrderedScalars(
                [16],
                0.05,
                '✓ Rétt! Eigingildi $A$ eru $4$ (einfalt) og $2$ (tvöfalt), svo $\\det A = 4 \\cdot 2 \\cdot 2 = 16$ (andhverfanlegt!).',
                'Ekki alveg — efra vinstra $2\\times 2$ blokkfylkið $\\begin{bmatrix}3 & 1\\\\ 1 & 3\\end{bmatrix}$ hefur eigingildin $4$ og $2$, og neðra hægra blokkið gefur $2$!'
              ),
            },
            hints: {
              idea: 'Fyrir blokk-þríhyrningsfylki eins og $A$ (núll í neðri vinstri blokk) eru eigingildin einfaldlega eigingildi hornalínublokkanna!',
              setup:
                'Þáttaðu $\\det(A - \\lambda I) = ((3-\\lambda)^2 - 1)(2 - \\lambda) = 0$. Fyrir neðra þríhyrningsfylkið $B$ eru eigingildin beint á hornalínunni.',
              checkpoint:
                'Millitékk: Fyrir $B$ fæst $\\lambda = 2$ (margfeldni $2$) og $\\lambda = 5$ (margfeldni $1$), $\\det B = 2 \\cdot 2 \\cdot 5 = 20$.',
            },
            solutionSteps: [
              'Fyrir $A$: $\\det(A - \\lambda I) = (\\lambda^2 - 6\\lambda + 8)(2 - \\lambda) = -(\\lambda - 4)(\\lambda - 2)^2 = 0$, svo $\\lambda = 4$ (margf. $1$), $\\lambda = 2$ (margf. $2$), $\\det A = 4 \\cdot 2^2 = 16 \\neq 0$ (andhverfanlegt).',
              'Fyrir $B$: neðra þríhyrningsfylki $\\implies \\lambda = 2$ (margf. $2$), $\\lambda = 5$ (margf. $1$), $\\det B = 20 \\neq 0$ (andhverfanlegt).',
            ],
            solutionTex:
              '\\det A = 4 \\cdot 2 \\cdot 2 = 16, \\qquad \\det B = 2 \\cdot 2 \\cdot 5 = 20',
            verificationTex:
              '\\text{tr}(A) = 3 + 3 + 2 = 8 = 4 + 2 + 2 \\;\\checkmark, \\qquad \\text{tr}(B) = 2 + 2 + 5 = 9 \\;\\checkmark',
          },
          {
            id: 'ws12_p2_b',
            label: 'Liður (b)',
            question:
              'Er fylkið $C = \\begin{bmatrix} 1 & 2 & 3 \\\\ 2 & 4 & 6 \\\\ 1 & 1 & 1 \\end{bmatrix}$ andhverfanlegt? Finnið eigingildin.',
            selfCheck: {
              kind: 'choice',
              prompt: 'Er C andhverfanlegt og hvers vegna?',
              options: [
                'Nei, lína 2 er 2·lína 1 svo det C = 0 og λ = 0 er eigingildi',
                'Já, vegna þess að öll stök C eru ólík núlli',
                'Já, eigingildin eru 1, 4 og 1',
                'Nei, vegna þess að sporið tr(C) = 6 er jákvætt',
              ],
              correctIndex: 0,
              successMsg:
                '✓ Rétt! Lína 2 er tvöföld lína 1 svo $\\det C = 0$ og $\\lambda = 0$ er eigingildi (hin tvö eigingildin uppfylla $\\lambda^2 - 6\\lambda - 4 = 0 \\implies 3 \\pm \\sqrt{13}$).',
              errorFeedback:
                'Ekki alveg — berðu saman 1. og 2. línu í fylkinu $C$!',
            },
            hints: {
              idea: 'Áður en þú reiknar $3 \\times 3$ ákveðu, leitaðu að línulega háðum línum eða dálkum!',
              setup:
                'Skoðaðu línu 2 $= 2\\cdot$ línu 1, sem þýðir $\\det C = 0 \\implies \\lambda = 0$ er eigingildi. Þáttaðu svo $\\lambda$ út úr kennijöfnunni.',
              checkpoint:
                'Millitékk: $\\det(C - \\lambda I) = -\\lambda(\\lambda^2 - 6\\lambda - 4) = 0$.',
            },
            solutionSteps: [
              'Lína 2 er $2\\cdot$ lína 1, svo $\\det C = 0$ og $C$ er **ekki andhverfanlegt** ($\\lambda_1 = 0$).',
              'Hin eigingildin fást úr $\\lambda^2 - 6\\lambda - 4 = 0 \\implies \\lambda_{2,3} = 3 \\pm \\sqrt{13}$ (öll með margfeldni $1$).',
            ],
            solutionTex:
              '\\lambda \\in \\{0,\\; 3 + \\sqrt{13},\\; 3 - \\sqrt{13}\\}, \\qquad \\det C = 0',
            verificationTex:
              '0 + (3+\\sqrt{13}) + (3-\\sqrt{13}) = 6 = 1 + 4 + 1 = \\text{tr}(C) \\;\\checkmark',
          },
          {
            id: 'ws12_p2_c',
            label: 'Liður (c)',
            question:
              'Finnið eigingildi og ákveðu tvinntölufylkisins $D = \\begin{bmatrix} 1 & i & 3 \\\\ i & 1 & -2i \\\\ 0 & 0 & 2+i \\end{bmatrix}$, og kannið andhverfanleika.',
            selfCheck: {
              kind: 'text',
              prompt: 'Tékka ákveðuna $\\det D$:',
              placeholder: 'Sláðu inn tvinntölu, t.d. a + bi',
              validate: expectComplexValue(
                4,
                2,
                '✓ Rétt! Eigingildin eru $1+i$, $1-i$ og $2+i$, svo $\\det D = (1+i)(1-i)(2+i) = 2(2+i) = 4 + 2i \\neq 0$ ($D$ er andhverfanlegt!).',
                'Ekki alveg — reiknaðu fyrst ákveðu $2 \\times 2$ blokksins $(1)(1) - i^2 = 2$, og margfaldaðu við hornalínustakið $2 + i$!'
              ),
            },
            hints: {
              idea: 'Rétt eins og $A$ er $D$ á efra blokk-þríhyrningsformi!',
              setup:
                'Leystu $\\det\\begin{bmatrix} 1-\\lambda & i \\\\ i & 1-\\lambda \\end{bmatrix} = (1-\\lambda)^2 - i^2 = (1-\\lambda)^2 + 1 = 0$, og lestu þriðja eigingildið beint úr $(3,3)$-stakinu.',
              checkpoint:
                'Millitékk: $(1 - \\lambda)^2 = -1 \\implies 1 - \\lambda = \\pm i \\implies \\lambda_{1,2} = 1 \\pm i$, og $\\lambda_3 = 2 + i$.',
            },
            solutionSteps: [
              'Blokk-þríhyrningsformið gefur $\\det(D - \\lambda I) = ((1-\\lambda)^2 + 1)(2 + i - \\lambda) = 0$.',
              'Eigingildin eru $\\lambda_1 = 1+i$, $\\lambda_2 = 1-i$, $\\lambda_3 = 2+i$ (öll einföld).',
              '$\\det D = (1+i)(1-i)(2+i) = (1 - i^2)(2+i) = 2(2+i) = 4 + 2i \\neq 0$, svo $D$ er **andhverfanlegt**.',
            ],
            solutionTex:
              '\\lambda \\in \\{1+i,\\; 1-i,\\; 2+i\\}, \\qquad \\det D = 4 + 2i \\neq 0',
            verificationTex:
              '(1+i) + (1-i) + (2+i) = 4 + i = 1 + 1 + (2+i) = \\text{tr}(D) \\;\\checkmark',
          },
        ],
      },

      // ------------------------------------------
      // WS12 — Dæmi 3
      // ------------------------------------------
      {
        id: 'ws12_p3',
        number: 3,
        pillLabel: 'Dæmi 3',
        title: 'Norm, innfeldi og horn',
        sourceTag: 'Vinnustofa 12 · Dæmi 3',
        statement:
          'Látum $\\mathbf{u} = (2, 1)$, $\\mathbf{v} = (1, 2)$ og $\\mathbf{w} = (-1, 1/2)$. Reiknið normin $\\|\\mathbf{u}\\|, \\|\\mathbf{v}\\|, \\|\\mathbf{w}\\|$, innfeldin milli þeirra, flokkið hornin og finnið einingarvigur hornréttan á $\\mathbf{u}$.',
        statementTex: [
          '\\mathbf{u} = (2, 1), \\qquad \\mathbf{v} = (1, 2), \\qquad \\mathbf{w} = \\left(-1, \\tfrac{1}{2}\\right)',
        ],
        visualId: 'ws12_p3',
        visualTitle: 'Horn og merki innfeldis',
        visualCaption:
          'Veldu par vigra til að sjá hvort hornið sé hvasst ($\\cdot > 0$, grænt), gleitt ($\\cdot < 0$, appelsínugult) eða $90^\\circ$ ($\\cdot = 0$, blátt).',
        subParts: [
          {
            id: 'ws12_p3_a',
            label: 'Liður (a)',
            question:
              'Reiknið normin $\\|\\mathbf{u}\\|, \\|\\mathbf{v}\\|, \\|\\mathbf{w}\\|$ og innfeldið $\\mathbf{u} \\cdot \\mathbf{v}$.',
            selfCheck: {
              kind: 'text',
              prompt: 'Tékka innfeldið $\\mathbf{u} \\cdot \\mathbf{v}$:',
              placeholder: 'Sláðu inn tölu, t.d. k',
              validate: expectOrderedScalars(
                [4],
                0.05,
                '✓ Rétt! $\\mathbf{u} \\cdot \\mathbf{v} = 2\\cdot 1 + 1\\cdot 2 = 4 > 0$ (hvasst horn!), og $\\|\\mathbf{u}\\| = \\|\\mathbf{v}\\| = \\sqrt{5}$, $\\|\\mathbf{w}\\| = \\frac{\\sqrt{5}}{2}$.',
                'Ekki alveg — notaðu $\\mathbf{u}\\cdot\\mathbf{v} = u_1 v_1 + u_2 v_2$.'
              ),
            },
            hints: {
              idea: 'Norm er $\\|\\mathbf{x}\\| = \\sqrt{x_1^2 + x_2^2}$ og innfeldi er $\\mathbf{x}\\cdot\\mathbf{y} = x_1 y_1 + x_2 y_2$.',
              setup:
                '$\\|\\mathbf{w}\\| = \\sqrt{(-1)^2 + (1/2)^2} = \\sqrt{5/4}$ og $\\mathbf{u}\\cdot\\mathbf{v} = (2)(1) + (1)(2)$.',
              checkpoint: 'Millitékk: $\\sqrt{5/4} = \\frac{\\sqrt{5}}{2}$.',
            },
            solutionSteps: [
              '$\\|\\mathbf{u}\\| = \\sqrt{2^2+1^2} = \\sqrt{5}$, $\\|\\mathbf{v}\\| = \\sqrt{1^2+2^2} = \\sqrt{5}$, $\\|\\mathbf{w}\\| = \\sqrt{1 + 1/4} = \\frac{\\sqrt{5}}{2}$.',
              '$\\mathbf{u} \\cdot \\mathbf{v} = 2\\cdot 1 + 1\\cdot 2 = 4$.',
            ],
            solutionTex:
              '\\|\\mathbf{u}\\| = \\|\\mathbf{v}\\| = \\sqrt{5}, \\quad \\|\\mathbf{w}\\| = \\frac{\\sqrt{5}}{2}, \\quad \\mathbf{u}\\cdot\\mathbf{v} = 4',
            verificationTex: '\\cos\\theta_{\\mathbf{u},\\mathbf{v}} = \\frac{4}{\\sqrt{5}\\sqrt{5}} = \\frac{4}{5} > 0 \\;\\checkmark',
          },
          {
            id: 'ws12_p3_b',
            label: 'Liður (b)',
            question:
              'Reiknið $\\mathbf{u}\\cdot\\mathbf{w}$ og $\\mathbf{v}\\cdot\\mathbf{w}$ og ákvarðið hvort hornin séu hvöss, gleið eða rétt.',
            selfCheck: {
              kind: 'text',
              prompt: 'Tékka innfeldið $\\mathbf{v} \\cdot \\mathbf{w}$:',
              placeholder: 'Sláðu inn tölu, t.d. k',
              validate: expectOrderedScalars(
                [0],
                0.05,
                '✓ Rétt! $\\mathbf{v}\\cdot\\mathbf{w} = -1 + 1 = 0$, svo $\\mathbf{v}$ og $\\mathbf{w}$ standa nákvæmlega $90^\\circ$ hornrétt!',
                'Ekki alveg — reiknaðu $(1)(-1) + (2)(1/2)$.'
              ),
            },
            hints: {
              idea: 'Merki innfeldisins segir strax til um tegund hornsins: $>0$ hvasst, $<0$ gleitt, $=0$ rétt horn ($90^\\circ$).',
              setup:
                '$\\mathbf{u}\\cdot\\mathbf{w} = 2(-1) + 1(1/2)$ og $\\mathbf{v}\\cdot\\mathbf{w} = 1(-1) + 2(1/2)$.',
              checkpoint: 'Millitékk: $\\mathbf{u}\\cdot\\mathbf{w} = -\\frac{3}{2} < 0$ (gleitt horn).',
            },
            solutionSteps: [
              '$\\mathbf{u}\\cdot\\mathbf{v} = 4 > 0 \\implies$ **hvasst horn**.',
              '$\\mathbf{u}\\cdot\\mathbf{w} = -2 + \\frac{1}{2} = -\\frac{3}{2} < 0 \\implies$ **gleitt horn**.',
              '$\\mathbf{v}\\cdot\\mathbf{w} = -1 + 1 = 0 \\implies$ **rétt horn ($90^\\circ$)**.',
            ],
            solutionTex:
              '\\mathbf{u}\\cdot\\mathbf{w} = -\\tfrac{3}{2} < 0 \\;(\\text{gleitt}), \\qquad \\mathbf{v}\\cdot\\mathbf{w} = 0 \\;(\\text{rétt } 90^\\circ)',
            verificationTex:
              '\\|\\mathbf{v} - \\mathbf{w}\\|^2 = 2^2 + (3/2)^2 = \\frac{25}{4} = 5 + \\frac{5}{4} = \\|\\mathbf{v}\\|^2 + \\|\\mathbf{w}\\|^2 \\;\\checkmark',
          },
          {
            id: 'ws12_p3_c',
            label: 'Liður (c)',
            question: 'Finnið einingarvigur $\\hat{\\mathbf{n}}$ sem er hornréttur á $\\mathbf{u} = (2, 1)$.',
            selfCheck: {
              kind: 'text',
              prompt: 'Tékka einingarvigurinn $\\hat{\\mathbf{n}}$ (má nota sqrt(k)):',
              placeholder: 'Sláðu inn vigur, t.d. (x₁, x₂)',
              validate: (raw: string) => {
                const parsed = parseScalarList(raw);
                if (!parsed || parsed.length !== 2) {
                  return {
                    ok: false,
                    feedback:
                      'Sláðu inn bæði hnit vigursins, t.d. (p/sqrt(k), q/sqrt(k)).',
                  };
                }
                const [x, y] = parsed;
                const dot = 2 * x + 1 * y;
                const len = Math.hypot(x, y);
                if (Math.abs(dot) > 0.06) {
                  return {
                    ok: false,
                    feedback: 'Þessi vigur er ekki hornréttur á (2, 1) — athugaðu að 2x + y = 0!',
                  };
                }
                if (Math.abs(len - 1) > 0.06) {
                  return {
                    ok: false,
                    feedback: 'Vigurinn er hornréttur á u, en mundu að staðla lengdina í 1 (deila með √5)!',
                  };
                }
                return {
                  ok: true,
                  feedback: '✓ Rétt! $\\pm\\left(-\\frac{1}{\\sqrt{5}}, \\frac{2}{\\sqrt{5}}\\right)$ er bæði hornréttur á $\\mathbf{u}$ og af lengd $1$.',
                };
              },
            },
            hints: {
              idea: 'Til að búa til vigur í $\\mathbb{R}^2$ hornréttan á $(a, b)$, víxlaðu hnitunum og breyttu einu formerki: $(-b, a)$ — og staðlaðu svo lengdina í $1$.',
              setup:
                'Taktu $\\mathbf{n} = (-1, 2)$ (því $(2,1)\\cdot(-1,2) = 0$) og deildu með $\\|\\mathbf{n}\\| = \\sqrt{5}$.',
              checkpoint:
                'Millitékk: $\\|(-1, 2)\\| = \\sqrt{1 + 4} = \\sqrt{5}$, svo bæði $\\pm\\frac{1}{\\sqrt{5}}(-1, 2)$ duga.',
            },
            solutionSteps: [
              'Vigurinn $\\mathbf{n} = (-1, 2)$ uppfyllir $(2, 1)\\cdot(-1, 2) = -2 + 2 = 0$.',
              'Stöðlum í einingarlengd: $\\hat{\\mathbf{n}} = \\pm\\frac{1}{\\sqrt{5}}(-1, 2) = \\pm\\left(-\\frac{1}{\\sqrt{5}}, \\frac{2}{\\sqrt{5}}\\right)$.',
            ],
            solutionTex:
              '\\hat{\\mathbf{n}} = \\pm\\left(-\\frac{1}{\\sqrt{5}},\\; \\frac{2}{\\sqrt{5}}\\right)',
            verificationTex:
              '\\mathbf{u}\\cdot\\hat{\\mathbf{n}} = \\frac{-2+2}{\\sqrt{5}} = 0 \\;\\checkmark, \\qquad \\|\\hat{\\mathbf{n}}\\| = \\sqrt{\\tfrac{1}{5} + \\tfrac{4}{5}} = 1 \\;\\checkmark',
          },
        ],
      },

      // ------------------------------------------
      // WS12 — Dæmi 4
      // ------------------------------------------
      {
        id: 'ws12_p4',
        number: 4,
        pillLabel: 'Dæmi 4',
        title: 'Rétthyrndur þríhyrningur $ABC$',
        sourceTag: 'Vinnustofa 12 · Dæmi 4',
        statement:
          'Punktarnir $A = (5, 2)$, $B = (3, 1)$ og $C = (1, 5)$ mynda þríhyrning í $\\mathbb{R}^2$. Kannið með innfeldi hvort þríhyrningurinn sé rétthyrndur, reiknið hliðarlengdirnar og berið saman við reglu Pýþagórasar.',
        statementTex: ['A = (5, 2), \\qquad B = (3, 1), \\qquad C = (1, 5)'],
        visualId: 'ws12_p4',
        visualTitle: 'Þríhyrningur $ABC$ í hnitakerfinu',
        visualCaption:
          'Þegar þú hefur tékkað rétta hornið birtist $90^\\circ$ hornamerkið í rétta hornpunktinum.',
        subParts: [
          {
            id: 'ws12_p4_a',
            label: 'Liður (a)',
            question:
              'Notið innfeldi hliðarvigranna til að athuga hvort þríhyrningurinn sé rétthyrndur og í hvaða hornpunkti.',
            selfCheck: {
              kind: 'choice',
              prompt: 'Er þríhyrningur ABC rétthyrndur?',
              options: [
                'Já, rétt horn í hornpunkti B',
                'Já, rétt horn í hornpunkti A',
                'Já, rétt horn í hornpunkti C',
                'Nei, ekkert innfeldi er núll',
              ],
              correctIndex: 0,
              successMsg:
                '✓ Rétt! $\\overrightarrow{BA} = (2, 1)$ og $\\overrightarrow{BC} = (-2, 4)$ hafa innfeldi $(2)(-2) + (1)(4) = 0$, svo hornið við $B$ er $90^\\circ$.',
              errorFeedback:
                'Ekki alveg — reiknaðu vigrana $\\overrightarrow{BA} = A - B$ og $\\overrightarrow{BC} = C - B$ og taktu innfeldið.',
            },
            hints: {
              idea: 'Hornið í hornpunkti $P$ er $90^\\circ$ ef innfeldi hliðarvigranna út frá $P$ er $0$.',
              setup:
                'Reiknaðu $\\overrightarrow{BA} = (5-3, 2-1) = (2, 1)$ og $\\overrightarrow{BC} = (1-3, 5-1) = (-2, 4)$.',
              checkpoint: 'Millitékk: $\\overrightarrow{BA} \\cdot \\overrightarrow{BC} = 2(-2) + 1(4) = 0$.',
            },
            solutionSteps: [
              '$\\overrightarrow{BA} = A - B = (2, 1)$ og $\\overrightarrow{BC} = C - B = (-2, 4)$.',
              '$\\overrightarrow{BA} \\cdot \\overrightarrow{BC} = 2(-2) + 1(4) = -4 + 4 = 0$, svo $\\triangle ABC$ er rétthyrndur í $B$.',
            ],
            solutionTex:
              '\\overrightarrow{BA} \\cdot \\overrightarrow{BC} = (2, 1)\\cdot(-2, 4) = 0 \\implies \\angle B = 90^\\circ',
            verificationTex:
              '\\overrightarrow{AB}\\cdot\\overrightarrow{AC} = (-2,-1)\\cdot(-4,3) = 5 \\neq 0, \\quad \\overrightarrow{CA}\\cdot\\overrightarrow{CB} = (4,-3)\\cdot(2,-4) = 20 \\neq 0 \\;\\checkmark',
          },
          {
            id: 'ws12_p4_b',
            label: 'Liður (b)',
            question:
              'Reiknið fjarlægðirnar $|AB|, |BC|$ og langhliðina $|AC|$ og berið saman við reglu Pýþagórasar.',
            selfCheck: {
              kind: 'text',
              prompt: 'Tékka lengd langhliðarinnar $|AC|$:',
              placeholder: 'Sláðu inn tölu, t.d. k',
              validate: expectOrderedScalars(
                [5],
                0.05,
                '✓ Rétt! $|AB| = \\sqrt{5}$, $|BC| = \\sqrt{20} = 2\\sqrt{5}$, og $|AC| = \\sqrt{25} = 5$. Pýþagóras: $(\\sqrt{5})^2 + (\\sqrt{20})^2 = 25 = 5^2$.',
                'Ekki alveg — reiknaðu $\\|C - A\\| = \\|(-4, 3)\\| = \\sqrt{16 + 9}$.'
              ),
            },
            hints: {
              idea: 'Fjarlægðin milli tveggja punkta er lengd mismunavigursins $\\|Q - P\\|$.',
              setup:
                '$|AB| = \\|(-2, -1)\\|$, $|BC| = \\|(-2, 4)\\|$, $|AC| = \\|(-4, 3)\\|$.',
              checkpoint: 'Millitékk: $|AB|^2 = 5$, $|BC|^2 = 20$, svo $|AB|^2 + |BC|^2 = 25$.',
            },
            solutionSteps: [
              '$|AB| = \\sqrt{2^2+1^2} = \\sqrt{5}$, $|BC| = \\sqrt{(-2)^2+4^2} = \\sqrt{20} = 2\\sqrt{5}$, $|AC| = \\sqrt{(-4)^2+3^2} = \\sqrt{25} = 5$.',
              '$|AB|^2 + |BC|^2 = 5 + 20 = 25 = |AC|^2$, eins og regla Pýþagórasar segir fyrir um.',
            ],
            solutionTex:
              '|AB| = \\sqrt{5}, \\quad |BC| = \\sqrt{20}, \\quad |AC| = 5, \\qquad 5 + 20 = 25',
            verificationTex: '|AB|^2 + |BC|^2 = 5 + 20 = 25 = |AC|^2 \\;\\checkmark',
          },
        ],
      },

      // ------------------------------------------
      // WS12 — Dæmi 5
      // ------------------------------------------
      {
        id: 'ws12_p5',
        number: 5,
        pillLabel: 'Dæmi 5',
        title: 'Hlutrúmsgildrur í $\\mathbb{R}^3$',
        sourceTag: 'Vinnustofa 12 · Dæmi 5',
        statement:
          'Ákvarðið fyrir hvert mengi $H_1, H_2, H_3 \\subseteq \\mathbb{R}^3$ hvort það sé hlutrúm í $\\mathbb{R}^3$ og rökstyðjið með hlutrúmaskilyrðunum þremur (eða gagndæmi):',
        statementTex: [
          'H_1 = \\{\\mathbf{v} : \\mathbf{v}\\cdot(1,1,1) = 0\\}, \\quad H_2 = \\{\\mathbf{v} : \\|\\mathbf{v}\\| = 1\\}, \\quad H_3 = \\{\\mathbf{v} : \\text{dist}((1,0,0), \\mathbf{v}) = 1\\}',
        ],
        visualId: 'ws12_p5',
        visualTitle: 'Hlutrúm í $\\mathbb{R}^3$: Slétta gegn hvelum',
        visualCaption:
          'Skiptu á milli $H_1, H_2$ og $H_3$ í 3D! Taktu eftir að $H_3$ fer í gegnum $\\mathbf{0}$ en er samt kúla!',
        subParts: [
          {
            id: 'ws12_p5_a',
            label: 'Liður (a) · H₁',
            question: 'Er $H_1 = \\{\\mathbf{v} \\in \\mathbb{R}^3 \\mid \\mathbf{v}\\cdot(1, 1, 1) = 0\\}$ hlutrúm í $\\mathbb{R}^3$?',
            selfCheck: {
              kind: 'choice',
              prompt: 'Er H₁ hlutrúm í ℝ³?',
              options: ['Já, hlutrúm', 'Nei, ekki hlutrúm'],
              correctIndex: 0,
              successMsg:
                '✓ Rétt! $H_1$ er slétta í gegnum núllpunktinn ($\\text{Nul}[1\\;1\\;1] = (1,1,1)^\\perp$).',
              errorFeedback:
                'Ekki alveg — athugaðu að $(0,0,0)\\cdot(1,1,1)=0$, og $(\\mathbf{u}+\\mathbf{v})\\cdot\\mathbf{n} = \\mathbf{u}\\cdot\\mathbf{n} + \\mathbf{v}\\cdot\\mathbf{n}$.',
            },
            hints: {
              idea: 'Athugaðu skilyrðin þrjú: $\\mathbf{0} \\in H_1$, lokun undir samlagningu og lokun undir skölun.',
              setup:
                'Ef $\\mathbf{u}\\cdot\\mathbf{n} = 0$ og $\\mathbf{v}\\cdot\\mathbf{n} = 0$, hvað er $(\\mathbf{u}+\\mathbf{v})\\cdot\\mathbf{n}$ og $(c\\mathbf{u})\\cdot\\mathbf{n}$?',
              checkpoint:
                'Millitékk: $H_1$ má einnig rita sem kjarnarúm $\\text{Nul}\\begin{bmatrix} 1 & 1 & 1 \\end{bmatrix}$.',
            },
            solutionSteps: [
              '(1) $\\mathbf{0}\\cdot(1,1,1) = 0 \\implies \\mathbf{0} \\in H_1$.',
              '(2) $(\\mathbf{u}+\\mathbf{v})\\cdot(1,1,1) = 0 + 0 = 0$, og (3) $(c\\mathbf{u})\\cdot(1,1,1) = c\\cdot 0 = 0$.',
            ],
            solutionTex: 'H_1 = \\{(1,1,1)\\}^\\perp = \\text{Nul}[1 \\; 1 \\; 1] \\text{ er hlutrúm}',
            verificationTex: '((1,-1,0) + (0,1,-1))\\cdot(1,1,1) = (1,0,-1)\\cdot(1,1,1) = 0 \\;\\checkmark',
          },
          {
            id: 'ws12_p5_b',
            label: 'Liður (b) · H₂',
            question: 'Er $H_2 = \\{\\mathbf{v} \\in \\mathbb{R}^3 \\mid \\|\\mathbf{v}\\| = 1\\}$ hlutrúm í $\\mathbb{R}^3$?',
            selfCheck: {
              kind: 'choice',
              prompt: 'Er H₂ hlutrúm í ℝ³?',
              options: ['Já, hlutrúm', 'Nei, ekki hlutrúm'],
              correctIndex: 1,
              successMsg:
                '✓ Rétt! Einingarhvelið inniheldur ekki núllvigurinn: $\\|\\mathbf{0}\\| = 0 \\neq 1$.',
              errorFeedback:
                'Ekki alveg — prófaðu alltaf fyrsta skilyrðið fyrst: er $\\mathbf{0} = (0,0,0)$ í $H_2$?',
            },
            hints: {
              idea: 'Byrjaðu á auðveldasta prófinu: er $\\mathbf{0} \\in H_2$?',
              setup: 'Reiknaðu lengd núllvigursins $\\|(0,0,0)\\|$.',
              checkpoint: 'Millitékk: $\\|\\mathbf{0}\\| = 0 \\neq 1$, svo $\\mathbf{0} \\notin H_2$.',
            },
            solutionSteps: [
              'Núllvigurinn hefur lengd $\\|\\mathbf{0}\\| = 0 \\neq 1$, svo $\\mathbf{0} \\notin H_2$. Einnig er $2\\mathbf{e}_1 \\notin H_2$.',
            ],
            solutionTex: '\\|\\mathbf{0}\\| = 0 \\neq 1 \\implies \\mathbf{0} \\notin H_2',
            verificationTex: '\\mathbf{e}_1 = (1,0,0) \\in H_2, \\text{ en } 2\\mathbf{e}_1 = (2,0,0) \\text{ hefur lengd } 2 \\neq 1 \\;\\checkmark',
          },
          {
            id: 'ws12_p5_c',
            label: 'Liður (c) · H₃',
            question:
              'Er $H_3 = \\{\\mathbf{v} \\in \\mathbb{R}^3 \\mid \\text{dist}((1, 0, 0), \\mathbf{v}) = 1\\}$ hlutrúm í $\\mathbb{R}^3$?',
            selfCheck: {
              kind: 'choice',
              prompt: 'Er H₃ hlutrúm í ℝ³?',
              options: [
                'Já, hlutrúm',
                'Nei, ekki hlutrúm',
              ],
              correctIndex: 1,
              successMsg:
                '✓ Frábært! Þú féllst ekki í gildruna: $\\mathbf{0} \\in H_3$ gildir því $\\|(1,0,0) - \\mathbf{0}\\| = 1$, en t.d. $(2,0,0) \\in H_3$ á meðan $2(2,0,0) = (4,0,0) \\notin H_3$!',
              errorFeedback:
                'Gildra! Þó að $\\mathbf{0} \\in H_3$ gildi (fjarlægð frá $(1,0,0)$ í $(0,0,0)$ er $1$) þarf líka að prófa skölun $c\\mathbf{u}$!',
            },
            hints: {
              idea: 'Varúð: Það að $\\mathbf{0} \\in H_3$ eitt og sér sannar EKKI að mengi sé hlutrúm! $H_3$ er kúla með miðju í $(1,0,0)$ og geisla $1$.',
              setup:
                'Prófaðu t.d. vigurinn $\\mathbf{u} = (2, 0, 0) \\in H_3$ (því $\\text{dist}((1,0,0), (2,0,0)) = 1$) og athugaðu hvort $2\\mathbf{u}$ eða $-\\mathbf{u}$ sé í $H_3$.',
              checkpoint:
                'Millitékk: $\\text{dist}((1,0,0), (4,0,0)) = 3 \\neq 1$ og $\\text{dist}((1,0,0), (-2,0,0)) = 3 \\neq 1$.',
            },
            solutionSteps: [
              'Gildruviðvörun: $\\text{dist}((1,0,0), \\mathbf{0}) = 1$, svo $\\mathbf{0} \\in H_3$ stenst!',
              'Hins vegar er $\\mathbf{u} = (2, 0, 0) \\in H_3$, en $2\\mathbf{u} = (4, 0, 0)$ hefur fjarlægð $3 \\neq 1$ frá $(1, 0, 0)$, svo $2\\mathbf{u} \\notin H_3$.',
            ],
            solutionTex:
              '\\mathbf{0} \\in H_3\\;(\\checkmark), \\quad \\mathbf{u} = (2,0,0) \\in H_3, \\quad 2\\mathbf{u} = (4,0,0) \\notin H_3 \\;(\\times)',
            verificationTex:
              '\\|(1,0,0) - (4,0,0)\\| = 3 \\neq 1 \\;\\checkmark',
          },
        ],
      },

      // ------------------------------------------
      // WS12 — Dæmi 6
      // ------------------------------------------
      {
        id: 'ws12_p6',
        number: 6,
        pillLabel: 'Dæmi 6',
        title: 'Geimverur og þríhyrningslaga skýjakljúfur',
        sourceTag: 'Vinnustofa 12 · Dæmi 6',
        statement:
          'Grunnur skýjakljúfs í laginu eins og þríhyrningur $ABC$ hefur hornpunktana $A = (1, 1)$ og $B = (5, 1)$. Hvar þarf þriðji hornpunkturinn $C = (x, y)$ að vera svo $\\triangle ABC$ verði (a) jafnhliða, og (b) rétthyrndur í $A$?',
        statementTex: ['A = (1, 1), \\qquad B = (5, 1), \\qquad C = (x, y)'],
        visualId: 'ws12_p6',
        visualTitle: 'Dragðu hornpunktinn $C = (x, y)$',
        visualCaption:
          'Dragðu $C$ um sléttuna og fylgstu með $|AC|, |BC|$ og innfeldinu $\\overrightarrow{AB}\\cdot\\overrightarrow{AC}$ breytast í rauntíma.',
        subParts: [
          {
            id: 'ws12_p6_a',
            label: 'Liður (a)',
            question:
              'Finnið hnit $C = (x, y)$ þannig að $\\triangle ABC$ sé **jafnhliða** ($|AC| = |BC| = |AB|$).',
            selfCheck: {
              kind: 'text',
              prompt: 'Tékka hnit $C = (x, y)$ (má nota sqrt(k) eða tugabrot):',
              placeholder: 'Sláðu inn vigur, t.d. (x₁, x₂)',
              validate: (raw: string) => {
                const parsed = parseScalarList(raw);
                if (!parsed || parsed.length !== 2) {
                  return {
                    ok: false,
                    feedback:
                      'Sláðu inn bæði hnit $x, y$, t.d. (a, b + c*sqrt(k)).',
                  };
                }
                const [cx, cy] = parsed;
                const yUp = 1 + 2 * Math.sqrt(3);
                const yDown = 1 - 2 * Math.sqrt(3);
                const ok =
                  Math.abs(cx - 3) <= 0.08 &&
                  (Math.abs(cy - yUp) <= 0.08 || Math.abs(cy - yDown) <= 0.08);
                return ok
                  ? {
                      ok: true,
                      feedback:
                        '✓ Hárrétt! $C = (3, 1 \\pm 2\\sqrt{3}) \\approx (3, 4.46)$ eða $(3, -2.46)$.',
                    }
                  : {
                      ok: false,
                      feedback:
                        'Ekki alveg — vegna samhverfu er $x = 3$ mitt á milli $1$ og $5$, og lengd hliðarinnar er $|AB| = 4$.',
                    };
              },
            },
            hints: {
              idea: 'Grunnlínan $AB$ er lárétt með lengd $4$. Í jafnhliða þríhyrningi er $x$-hnit $C$ á miðlínunni og hæðin fæst úr Pýþagórasi.',
              setup:
                'Miðja $AB$ gefur $x = \\frac{1+5}{2} = 3$. Þá þarf $|AC|^2 = (3 - 1)^2 + (y - 1)^2 = 4^2 = 16$.',
              checkpoint:
                'Millitékk: $(y - 1)^2 = 16 - 4 = 12$, svo $y - 1 = \\pm\\sqrt{12} = \\pm 2\\sqrt{3}$.',
            },
            solutionSteps: [
              'Lengd grunnlínunnar er $|AB| = 5 - 1 = 4$. Úr $|AC|^2 = |BC|^2$ fæst $(x-1)^2 = (x-5)^2 \\implies x = 3$.',
              'Úr $|AC|^2 = 16$ fæst $(3-1)^2 + (y-1)^2 = 16 \\implies (y-1)^2 = 12 \\implies y = 1 \\pm 2\\sqrt{3}$.',
            ],
            solutionTex: 'C = \\left(3,\\; 1 \\pm 2\\sqrt{3}\\right) \\approx (3,\\; 4.46) \\text{ eða } (3,\\; -2.46)',
            verificationTex:
              '|AC| = \\sqrt{2^2 + (2\\sqrt{3})^2} = \\sqrt{4 + 12} = 4 = |AB| = |BC| \\;\\checkmark',
          },
          {
            id: 'ws12_p6_b',
            label: 'Liður (b)',
            question:
              'Hvaða skilyrði þurfa hnitin $C = (x, y)$ að uppfylla svo $\\triangle ABC$ sé **rétthyrndur í $A$**?',
            selfCheck: {
              kind: 'choice',
              prompt: 'Veldu rétt skilyrði fyrir réttu horni í A:',
              options: [
                '$x = 1$ og $y \\neq 1$ (lóðrétt lína upp og niður frá $A$)',
                '$x = 5$ og $y \\neq 1$',
                '$y = 1$ og $x \\neq 1$',
                '$x = 3$ og $y = 5$',
              ],
              correctIndex: 0,
              successMsg:
                '✓ Rétt! $\\overrightarrow{AB}\\cdot\\overrightarrow{AC} = 4(x - 1) = 0 \\implies x = 1$ (og $y \\neq 1$ svo $C \\neq A$).',
              errorFeedback:
                'Ekki alveg — reiknaðu innfeldið $\\overrightarrow{AB} \\cdot \\overrightarrow{AC} = (4, 0) \\cdot (x - 1, y - 1) = 0$.',
            },
            hints: {
              idea: 'Hornið í $A$ er $90^\\circ$ þá og því aðeins að $\\overrightarrow{AB} \\cdot \\overrightarrow{AC} = 0$ (og $C \\neq A$).',
              setup:
                'Skrifaðu $\\overrightarrow{AB} = (4, 0)$ og $\\overrightarrow{AC} = (x - 1, y - 1)$ og settu innfeldið jafnt $0$.',
              checkpoint:
                'Millitékk: $4(x - 1) + 0(y - 1) = 0$ segir ekkert um $y$ (annað en að $C$ megi ekki lenda ofan á $A$).',
            },
            solutionSteps: [
              '$\\overrightarrow{AB} = (4, 0)$ og $\\overrightarrow{AC} = (x - 1, y - 1)$.',
              '$\\overrightarrow{AB} \\cdot \\overrightarrow{AC} = 4(x - 1) = 0 \\iff x = 1$, og við krefjumst $y \\neq 1$ til að punktarnir myndi alvöru þríhyrning.',
            ],
            solutionTex:
              '\\overrightarrow{AB} \\cdot \\overrightarrow{AC} = 4(x - 1) = 0 \\iff x = 1 \\;\\;(y \\neq 1)',
            verificationTex:
              '\\text{Fyrir } C = (1, y): \\; \\overrightarrow{AC} = (0, y - 1) \\perp (4, 0) = \\overrightarrow{AB} \\;\\checkmark',
          },
        ],
      },

      // ------------------------------------------
      // WS12 — Dæmi 7
      // ------------------------------------------
      {
        id: 'ws12_p7',
        number: 7,
        pillLabel: 'Dæmi 7',
        title: 'Sönnun: $\\text{Nul } A = (\\text{Row } A)^\\perp$',
        sourceTag: 'Vinnustofa 12 · Dæmi 7',
        statement:
          'Sannið að fyrir sérhvert $m \\times n$ fylki $A$ sé kjarnarúm $A$ nákvæmlega hornrétta fyllirúmi línurúmsins: $\\text{Nul } A = (\\text{Row } A)^\\perp$.',
        statementTex: ['\\text{Nul } A = (\\text{Row } A)^\\perp \\subseteq \\mathbb{R}^n'],
        visualId: 'ws12_p7',
        visualTitle: 'Línurúm $\\text{Row } A$ og kjarnarúm $\\text{Nul } A$ mætast í $90^\\circ$',
        visualCaption:
          'Renndu vigrinum $\\mathbf{w} \\in \\text{Row } A$ um línurúmassléttuna og sjáðu að $\\mathbf{w} \\cdot \\mathbf{x} = 0$ gildir fyrir alla vigra í $\\text{Nul } A$.',
        subParts: [
          {
            id: 'ws12_p7_a',
            label: 'Skref 1 · Skilgreining',
            question:
              'Látum $\\mathbf{r}_1, \\dots, \\mathbf{r}_m \\in \\mathbb{R}^n$ vera línur fylkisins $A$. Hvað þýðir jafnan $A\\mathbf{x} = \\mathbf{0}$ (þ.e. $\\mathbf{x} \\in \\text{Nul } A$) út frá innfeldum við línurnar?',
            selfCheck: {
              kind: 'choice',
              prompt: 'Hvað jafngildir Ax = 0?',
              options: [
                '$\\mathbf{r}_i \\cdot \\mathbf{x} = 0$ fyrir allar línur $i = 1, \\dots, m$',
                '$\\mathbf{r}_1 + \\dots + \\mathbf{r}_m = \\mathbf{x}$',
                '$\\mathbf{c}_j \\cdot \\mathbf{x} = 0$ fyrir alla dálka $A$',
                '$\\|\\mathbf{x}\\| = 0$',
              ],
              correctIndex: 0,
              successMsg:
                '✓ Hárrétt! Hvert stak í $A\\mathbf{x}$ er innfeldi samsvarandi línu við $\\mathbf{x}$.',
              errorFeedback:
                'Ekki alveg — hugsaðu um hvernig fylkjamargföldunin $A\\mathbf{x}$ er skilgreind línu fyrir línu.',
            },
            hints: {
              idea: 'Skrifaðu $A$ út eftir línum sínum og taktu margfeldið $A\\mathbf{x}$.',
              setup:
                '$A\\mathbf{x} = \\begin{bmatrix} \\mathbf{r}_1 \\cdot \\mathbf{x} \\\\ \\vdots \\\\ \\mathbf{r}_m \\cdot \\mathbf{x} \\end{bmatrix} = \\begin{bmatrix} 0 \\\\ \\vdots \\\\ 0 \\end{bmatrix}$.',
              checkpoint:
                'Millitékk: Vigur er í $\\text{Nul } A$ þá og því aðeins að hann sé hornréttur á sérhverja línu $A$.',
            },
            solutionSteps: [
              'Þar sem $i$-ta stakið í $A\\mathbf{x}$ er $\\mathbf{r}_i \\cdot \\mathbf{x}$ gildir $\\mathbf{x} \\in \\text{Nul } A \\iff \\mathbf{r}_i \\cdot \\mathbf{x} = 0$ fyrir öll $i = 1, \\dots, m$.',
            ],
            solutionTex:
              '\\mathbf{x} \\in \\text{Nul } A \\iff \\mathbf{r}_1 \\cdot \\mathbf{x} = 0,\\; \\dots,\\; \\mathbf{r}_m \\cdot \\mathbf{x} = 0',
            verificationTex:
              'A\\mathbf{x} = \\begin{bmatrix} \\mathbf{r}_1^T \\\\ \\vdots \\\\ \\mathbf{r}_m^T \\end{bmatrix}\\mathbf{x} = \\begin{bmatrix} \\mathbf{r}_1 \\cdot \\mathbf{x} \\\\ \\vdots \\\\ \\mathbf{r}_m \\cdot \\mathbf{x} \\end{bmatrix} \\;\\checkmark',
          },
          {
            id: 'ws12_p7_b',
            label: 'Skref 2 · $\\text{Nul } A \\subseteq (\\text{Row } A)^\\perp$',
            question:
              'Ef $\\mathbf{x} \\in \\text{Nul } A$, hvers vegna leiðir $\\mathbf{r}_i \\cdot \\mathbf{x} = 0$ til þess að $\\mathbf{w} \\cdot \\mathbf{x} = 0$ fyrir *sérhvern* vigur $\\mathbf{w} \\in \\text{Row } A$?',
            selfCheck: {
              kind: 'choice',
              prompt: 'Veldu rétta rökstuðninginn fyrir Nul A ⊆ (Row A)⊥:',
              options: [
                'Því $\\mathbf{w} = c_1\\mathbf{r}_1 + \\dots + c_m\\mathbf{r}_m$ og innfeldi dreifist yfir línulegar samantektir: $\\mathbf{w}\\cdot\\mathbf{x} = \\sum c_i(\\mathbf{r}_i\\cdot\\mathbf{x}) = 0$',
                'Því $\\text{Row } A$ inniheldur aðeins eina línu',
                'Því sérhver vigur í $\\text{Row } A$ hefur lengd $1$',
                'Því $\\det(A) \\neq 0$ gildir fyrir öll $m \\times n$ fylki',
              ],
              correctIndex: 0,
              successMsg:
                '✓ Nákvæmlega! Línuleiki innfeldisins flytur hornréttleika af grunninum/línunum yfir á allt spannið $\\text{Row } A$.',
              errorFeedback:
                'Ekki alveg — hvað þýðir að $\\mathbf{w} \\in \\text{Row } A = \\text{Span}\\{\\mathbf{r}_1, \\dots, \\mathbf{r}_m\\}$?',
            },
            hints: {
              idea: 'Línurúmið $\\text{Row } A$ er spann línanna $\\mathbf{r}_1, \\dots, \\mathbf{r}_m$.',
              setup:
                'Taktu handahófskenndan vigur $\\mathbf{w} = c_1\\mathbf{r}_1 + \\dots + c_m\\mathbf{r}_m \\in \\text{Row } A$ og reiknaðu $\\mathbf{w} \\cdot \\mathbf{x}$.',
              checkpoint:
                'Millitékk: $\\mathbf{w}\\cdot\\mathbf{x} = c_1(\\mathbf{r}_1\\cdot\\mathbf{x}) + \\dots + c_m(\\mathbf{r}_m\\cdot\\mathbf{x}) = 0$.',
            },
            solutionSteps: [
              'Sérhver $\\mathbf{w} \\in \\text{Row } A$ er línuleg samantekt $\\mathbf{w} = \\sum_{i=1}^m c_i\\mathbf{r}_i$.',
              'Þar sem $\\mathbf{r}_i \\cdot \\mathbf{x} = 0$ fyrir öll $i$ verður $\\mathbf{w}\\cdot\\mathbf{x} = \\sum_{i=1}^m c_i(\\mathbf{r}_i\\cdot\\mathbf{x}) = 0$, svo $\\mathbf{x} \\in (\\text{Row } A)^\\perp$.',
            ],
            solutionTex:
              '\\mathbf{w}\\cdot\\mathbf{x} = \\left(\\sum_{i=1}^m c_i \\mathbf{r}_i\\right)\\cdot\\mathbf{x} = \\sum_{i=1}^m c_i(\\mathbf{r}_i\\cdot\\mathbf{x}) = 0',
            verificationTex:
              '\\text{Nul } A \\subseteq (\\text{Row } A)^\\perp \\;\\checkmark',
          },
          {
            id: 'ws12_p7_c',
            label: 'Skref 3 · Hina áttina & ályktun',
            question:
              'Hvernig klárum við sönnunina í hina áttina ($(\\text{Row } A)^\\perp \\subseteq \\text{Nul } A$) og hvernig tengist þetta Víddarsetningunni?',
            selfCheck: {
              kind: 'choice',
              prompt: 'Veldu réttu lokaröksemdina:',
              options: [
                'Línurnar $\\mathbf{r}_i$ eru sjálfar í $\\text{Row } A$ svo $\\mathbf{x} \\in (\\text{Row } A)^\\perp \\implies \\mathbf{r}_i\\cdot\\mathbf{x}=0 \\implies A\\mathbf{x}=\\mathbf{0}$, og $\\dim(\\text{Row } A) + \\dim(\\text{Nul } A) = n$',
                'Við þurfum að sýna að $A$ sé samhverft ($A^T = A$)',
                'Því $\\text{Row } A = \\text{Col } A$ gildir alltaf',
                'Því $A$ hefur alltaf andhverfu',
              ],
              correctIndex: 0,
              successMsg:
                '✓ Fullkomin sönnun! Nú sérðu líka *rúmfræðilega* ástæðuna fyrir Víddarsetningunni: $\\text{Row } A$ og $\\text{Nul } A$ eru hornrétt fyllirúm í $\\mathbb{R}^n$!',
              errorFeedback:
                'Ekki alveg — ef $\\mathbf{x}$ er hornrétt á *alla* vigra í $\\text{Row } A$, þá er $\\mathbf{x}$ sérstaklega hornrétt á línurnar $\\mathbf{r}_i$ sjálfar!',
            },
            hints: {
              idea: 'Hver einasta lína $\\mathbf{r}_i$ liggur sjálf í $\\text{Row } A$.',
              setup:
                'Ef $\\mathbf{x} \\in (\\text{Row } A)^\\perp$, gildir $\\mathbf{w}\\cdot\\mathbf{x} = 0$ fyrir öll $\\mathbf{w} \\in \\text{Row } A$, og því sérstaklega fyrir $\\mathbf{w} = \\mathbf{r}_i$.',
              checkpoint:
                'Millitékk: $\\text{rank } A + \\text{nullity } A = \\dim(\\text{Row } A) + \\dim((\\text{Row } A)^\\perp) = n$.',
            },
            solutionSteps: [
              'Ef $\\mathbf{x} \\in (\\text{Row } A)^\\perp$, þá er $\\mathbf{r}_i \\cdot \\mathbf{x} = 0$ fyrir allar línur $i = 1, \\dots, m$ (því $\\mathbf{r}_i \\in \\text{Row } A$), svo $A\\mathbf{x} = \\mathbf{0}$, þ.e. $\\mathbf{x} \\in \\text{Nul } A$.',
              'Þar með er $\\text{Nul } A = (\\text{Row } A)^\\perp$ sannað í báðar áttir.',
            ],
            solutionTex:
              '\\text{Nul } A = (\\text{Row } A)^\\perp, \\qquad \\dim(\\text{Row } A) + \\dim(\\text{Nul } A) = n',
            verificationTex:
              '\\mathbb{R}^n = \\text{Row } A \\oplus \\text{Nul } A \\;(\\text{hornrétt sammengisliðun}) \\;\\checkmark',
          },
        ],
      },
    ],
  },
];

export function getWorkshopById(id: WorkshopId): WorkshopSpec | undefined {
  return WORKSHOPS.find((w) => w.id === id);
}
