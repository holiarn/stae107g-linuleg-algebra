import React, { useState, useEffect, useMemo } from 'react';
import { X, Search, BookOpen } from 'lucide-react';
import { MathTex, MathText } from './MathTex';

export interface TheoremEntry {
  number: number;
  title: string;
  unitTag: string;
  formulaTex: string;
  summary: string;
}

export const KEY_THEOREMS: TheoremEntry[] = [
  {
    number: 1,
    title: 'Setning 2.2 (Tilvist og ótvíræðni lausna)',
    unitTag: 'Eining 1',
    formulaTex:
      '[A \\mid \\mathbf{b}] \\text{ samkvæmt} \\iff \\text{síðasti dálkur er EKKI vendidálkur}',
    summary:
      'Samkvæmt kerfi hefur (a) **einkvæma lausn** ef engar frjálsar breytur eru til staðar, en (b) **óendanlega margar lausnir** ef a.m.k. ein frjáls breyta er til staðar.',
  },
  {
    number: 2,
    title: 'Setning 5.3 (Staðlaða fylkið fyrir línulega vörpun)',
    unitTag: 'Eining 1–2',
    formulaTex:
      'T(\\mathbf{x}) = A\\mathbf{x}, \\qquad A = \\begin{bmatrix} T(\\mathbf{e}_1) & T(\\mathbf{e}_2) & \\cdots & T(\\mathbf{e}_n) \\end{bmatrix}',
    summary:
      'Sérhver línuleg vörpun $T: \\mathbb{R}^n \\to \\mathbb{R}^m$ ræðst ótvírætt af myndum staðalgrunnvigranna $\\mathbf{e}_1, \\dots, \\mathbf{e}_n$.',
  },
  {
    number: 3,
    title: 'Setning 7.5 & 14.6 (Langa setningin um andhverfanleg fylki)',
    unitTag: 'Eining 2–4',
    formulaTex:
      'A \\text{ andhverfanlegt} \\iff \\det A \\neq 0 \\iff \\text{rank } A = n \\iff \\text{Nul } A = \\{\\mathbf{0}\\} \\iff \\text{Col } A = \\mathbb{R}^n',
    summary:
      'Fyrir $n \\times n$ ferningsfylki $A$ standa eða falla öll 16 skilyrðin saman (vendistök, einkvæm lausn, línulegt óhæði dálka, eintækni/átækni og $\\lambda = 0$ ekki eigingildi).',
  },
  {
    number: 4,
    title: 'Reglur um ákveður & línuaðgerðir',
    unitTag: 'Eining 3',
    formulaTex:
      '\\det(AB) = \\det A \\det B, \\quad \\det(kA) = k^n \\det A, \\quad \\det(A^T) = \\det A, \\quad \\det(A^{-1}) = \\frac{1}{\\det A}',
    summary:
      'Línuskipti breyta formerki ($\\times -1$), margföldun *einnar* línu með $k$ margfaldar $\\det$ með $k$, en $R_i \\leftarrow R_i + cR_j$ breytir ákveðunni **ekki**.',
  },
  {
    number: 5,
    title: 'Regla Cramers',
    unitTag: 'Eining 3',
    formulaTex:
      'x_i = \\frac{\\det(A_i)}{\\det(A)} \\qquad (\\text{þegar } \\det A \\neq 0)',
    summary:
      'Þar sem $A_i$ fæst úr $n \\times n$ fylkinu $A$ með því að skipta $i$-ta dálkinum út fyrir vigurinn $\\mathbf{b}$ í $A\\mathbf{x} = \\mathbf{b}$.',
  },
  {
    number: 6,
    title: 'Setning 14.5 (Rank-nullity / Víddarsetningin)',
    unitTag: 'Eining 4',
    formulaTex:
      '\\text{rank } A + \\text{nullity } A = n \\qquad (\\dim \\text{Col } A + \\dim \\text{Nul } A = \\text{fjöldi dálka } A)',
    summary:
      'Fjöldi vendidálka plús fjöldi frjálsra breyta er ávallt jafn heildarfjölda dálka $n$ í $m \\times n$ fylki $A$.',
  },
  {
    number: 7,
    title: 'Hnitaskipti (B-hnit og skipti B → C)',
    unitTag: 'Eining 4',
    formulaTex:
      '\\mathbf{x} = P_{\\mathcal{B}}[\\mathbf{x}]_{\\mathcal{B}}, \\qquad [\\mathbf{x}]_{\\mathcal{C}} = P_{\\mathcal{C}\\leftarrow\\mathcal{B}}[\\mathbf{x}]_{\\mathcal{B}}, \\qquad P_{\\mathcal{C}\\leftarrow\\mathcal{B}} = P_{\\mathcal{C}}^{-1} P_{\\mathcal{B}}',
    summary:
      'Þar sem $P_{\\mathcal{B}} = [\\mathbf{b}_1 \\cdots \\mathbf{b}_n]$. Reiknað í framkvæmd með $[P_{\\mathcal{C}} \\mid P_{\\mathcal{B}}] \\sim [I \\mid P_{\\mathcal{C}\\leftarrow\\mathcal{B}}]$.',
  },
  {
    number: 8,
    title: 'Setning 16.4 & 19.4 (Ámóta fylki, kennijafna & eigingildi)',
    unitTag: 'Eining 5',
    formulaTex:
      '\\det(A - \\lambda I) = 0, \\qquad \\det A = \\prod_{i=1}^n \\lambda_i, \\qquad \\text{tr } A = \\sum_{i=1}^n \\lambda_i',
    summary:
      'Ámóta fylki ($B = PAP^{-1}$) hafa sömu kennimargliðu, sömu eigingildi, sömu ákveðu og sama rank. Hornalínugering $A = PDP^{-1}$ jafngildir $AP = PD$ með $\\det P \\neq 0$.',
  },
  {
    number: 9,
    title: 'Aðferð Gram-Schmidt & Normaljafna minnstu fervika',
    unitTag: 'Eining 6',
    formulaTex:
      '\\mathbf{v}_k = \\mathbf{x}_k - \\sum_{j=1}^{k-1} \\frac{\\mathbf{x}_k \\cdot \\mathbf{v}_j}{\\mathbf{v}_j \\cdot \\mathbf{v}_j}\\mathbf{v}_j, \\qquad A^T A \\hat{\\mathbf{x}} = A^T \\mathbf{b}',
    summary:
      'Gram-Schmidt breytir línulega óháðum grunni í þverstæðan grunn. Lausn minnstu fervika $\\hat{\\mathbf{x}}$ lágmarkar $\\|\\mathbf{b} - A\\mathbf{x}\\|$ þannig að $\\mathbf{b} - A\\hat{\\mathbf{x}} \\in (\\text{Col } A)^\\perp$.',
  },
  {
    number: 10,
    title: 'Setning 23.4 & 23.5 (Rófsetningin fyrir samhverf fylki)',
    unitTag: 'Eining 6',
    formulaTex:
      'A^T = A \\;\\Longleftrightarrow\\; A = PDP^T \\quad (\\text{þar sem } P^{-1} = P^T)',
    summary:
      'Raungilt samhverft fylki hefur eingöngu rauneigingildi, eiginrúm ólíkra eigingilda standa $90^\\circ$ hornrétt hvort á annað og fylkið er ávallt þverhornalínugeranlegt.',
  },
];

export interface TheoremDrawerProps {
  open: boolean;
  onClose: () => void;
}

export const TheoremDrawer: React.FC<TheoremDrawerProps> = ({
  open,
  onClose,
}) => {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return KEY_THEOREMS;
    return KEY_THEOREMS.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.summary.toLowerCase().includes(q) ||
        t.unitTag.toLowerCase().includes(q)
    );
  }, [query]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      {/* Slide-over Panel */}
      <div className="relative z-10 flex h-full w-full max-w-xl flex-col bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                Lykilsetningar á prófi (STÆ107G)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                10 mikilvægustu setningarnar til að vitna í í rökstuðningi
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            aria-label="Loka glugga"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Search Input */}
        <div className="px-6 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Leita að setningu (t.d. Cramer, Rank, Rófsetningin)..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-4 py-2 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        {/* Theorems List */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {filtered.map((th) => (
            <div
              key={th.number}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4 space-y-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-xs font-mono font-bold text-white">
                    {th.number}
                  </span>
                  <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white">
                    {th.title}
                  </h3>
                </div>
                <span className="shrink-0 rounded bg-slate-200 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                  {th.unitTag}
                </span>
              </div>

              <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-2 text-xs overflow-x-auto text-center">
                <MathTex tex={th.formulaTex} block />
              </div>

              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                <MathText text={th.summary} />
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default TheoremDrawer;
