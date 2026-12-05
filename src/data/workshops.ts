export type WorkshopId = 'ws11' | 'ws12';

export type WorkshopVisualId =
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
        feedback: 'Sláðu inn tölur aðskildar með kommu (t.d. 3, 1).',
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
        feedback: 'Sláðu inn tölugildi aðskilin með kommu (t.d. 608, 607).',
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
        feedback: 'Skrifaðu svarið á forminu a + bi (t.d. 3+i eða -1-i).',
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
        feedback: 'Skrifaðu bæði eigingildin (t.d. 2+i, 2-i eða 2±i).',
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
// VINNUSTOFA 11 & 12 DATA
// ==========================================

export const WORKSHOPS: WorkshopSpec[] = [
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
          'Renndu $k$ frá $0$ upp í $5$ til að sjá hvernig $A^k\\mathbf{x}$ teygist hraðar í stefnu stærra eigingildisins $\\mathbf{v}_1 = (1,1)$.',
        subParts: [
          {
            id: 'ws11_p1_a',
            label: 'Liður (a)',
            question:
              'Finnið eigingildi fylkisins $A$ og samsvarandi eiginvigra $\\mathbf{v}_1, \\mathbf{v}_2$.',
            selfCheck: {
              kind: 'text',
              prompt: 'Tékka eigingildin (t.d. 3, 1):',
              placeholder: 't.d. 3, 1',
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
              prompt: 'Tékka vigurinn A⁵x (t.d. x₁, x₂):',
              placeholder: 't.d. 608, 607',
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
          'Dragðu árafjöldann $n$ og sjáðu hvernig $(m_n, u_n)$ færist eftir línunni $m + u = 40$ að jafnvægislínunni $\\text{Span}\\{(2, 1)\\}$.',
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
              prompt: 'Tékka eigingildin tvö (t.d. 1, 0.7):',
              placeholder: 't.d. 1, 0.7',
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
              prompt: 'Tékka stuðlana c₁, c₂ (má nota brot eins og 40/3, -50/3):',
              placeholder: 't.d. 40/3, -50/3',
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
              placeholder: 't.d. 80/3, 40/3',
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
              prompt: 'Tékka hornalínustök [T]_B (fjórar tölur):',
              placeholder: 't.d. 1, -1, 1, -1',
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
              prompt: 'Tékka eigingildin (t.d. 1, -1):',
              placeholder: 't.d. 1, -1',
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
              prompt: 'Tékka víddirnar dim E(1), dim E(-1):',
              placeholder: 't.d. 2, 2',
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
              prompt: 'Tékka útkomuna z + u - v:',
              placeholder: 't.d. -1',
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
              prompt: 'Tékka margfeldið zu (á forminu a + bi):',
              placeholder: 't.d. 3+i',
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
              prompt: 'Tékka |w + u| (t.d. sqrt(5) eða √5):',
              placeholder: 't.d. sqrt(5)',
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
              prompt: 'Tékka nefnarana |u|², |v|² (t.d. 13, 26):',
              placeholder: 't.d. 13, 26',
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
              prompt: 'Tékka v/u (t.d. -1-i):',
              placeholder: 't.d. -1-i',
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
          'A = \\begin{bmatrix} 1 & 1 \\\\ 1 & 0 \\end{bmatrix}, \\qquad \\varphi = \\frac{1 + \\sqrt{5}}{2} \\approx 1.618',
        ],
        visualId: 'ws11_p6',
        visualTitle: 'Fibonacci-vigrar stefna að gullinsniðinu',
        visualCaption:
          'Vigrarnir $(F_{n+1}, F_n)$ hallast ört að eiginlínu $\\lambda_1 = \\varphi$ svo $F_{n+1}/F_n \\to \\varphi$.',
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
          'Þar sem $\\lambda = 2 \\pm i$ er $\\sqrt{a^2+b^2} = \\sqrt{5} > 1$, svo $A^k\\mathbf{x}_0$ snýst og teygist út í spíral.',
        subParts: [
          {
            id: 'ws12_p1_a',
            label: 'Liður (a)',
            question: 'Finnið eigingildi og tvinneiginvigra fylkisins $A$.',
            selfCheck: {
              kind: 'text',
              prompt: 'Tékka tvinneigingildin (t.d. 2+i, 2-i):',
              placeholder: 't.d. 2+i, 2-i',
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
              prompt: 'Tékka det A:',
              placeholder: 't.d. 5',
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
              prompt: 'Tékka det A:',
              placeholder: 't.d. 16',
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
              prompt: 'Tékka det D (á forminu a + bi):',
              placeholder: 't.d. 4+2i',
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
              prompt: 'Tékka innfeldið u · v:',
              placeholder: 't.d. 4',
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
              prompt: 'Tékka innfeldið v · w:',
              placeholder: 't.d. 0',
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
              prompt: 'Tékka einingarvigurinn (t.d. -1/sqrt(5), 2/sqrt(5)):',
              placeholder: 't.d. -1/sqrt(5), 2/sqrt(5)',
              validate: (raw: string) => {
                const parsed = parseScalarList(raw);
                if (!parsed || parsed.length !== 2) {
                  return {
                    ok: false,
                    feedback:
                      'Sláðu inn bæði hnit vigursins (t.d. -1/sqrt(5), 2/sqrt(5)).',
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
              prompt: 'Tékka lengd langhliðarinnar |AC|:',
              placeholder: 't.d. 5',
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
              prompt: 'Er H₃ hlutrúm í ℝ³? (Varúð — gildra!)',
              options: [
                'Já, hlutrúm',
                'Nei, ekki hlutrúm (þótt 0 ∈ H₃ haldi!)',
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
              prompt: 'Tékka hnit C = (x, y) (t.d. 3, 1 + 2*sqrt(3)):',
              placeholder: 't.d. 3, 1 + 2*sqrt(3)',
              validate: (raw: string) => {
                const parsed = parseScalarList(raw);
                if (!parsed || parsed.length !== 2) {
                  return {
                    ok: false,
                    feedback:
                      'Sláðu inn bæði hnit $x, y$ (t.d. 3, 1 + 2*sqrt(3)).',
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
