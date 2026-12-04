import React from 'react';
import { Calculator } from 'lucide-react';
import { MathTex } from './MathTex';
import { fmtNum } from '../math/linalg';

export interface LiveCalcCardProps {
  /** Small caption under the title, e.g. which exam formula is shown */
  caption?: React.ReactNode;
  /** One KaTeX display line per entry (rendered top-to-bottom) */
  lines: string[];
  /** Optional verdict / footer row */
  footer?: React.ReactNode;
  className?: string;
}

/**
 * "Lifandi útreikningur": a compact KaTeX card that plugs the simulator's
 * current numbers into the exact exam formula.
 */
export const LiveCalcCard: React.FC<LiveCalcCardProps> = ({
  caption,
  lines,
  footer,
  className = '',
}) => (
  <div
    className={`math-compact rounded-xl border border-indigo-500/30 bg-indigo-500/[0.05] dark:bg-indigo-500/[0.08] px-3 py-2.5 space-y-1.5 ${className}`}
  >
    <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-indigo-700 dark:text-indigo-300">
      <Calculator className="h-3.5 w-3.5" />
      <span>Lifandi útreikningur</span>
    </div>
    {caption && (
      <p className="text-[11px] leading-snug text-slate-600 dark:text-slate-400">{caption}</p>
    )}
    <div className="space-y-1 text-[12.5px] text-slate-800 dark:text-slate-100">
      {lines.map((tex, i) => (
        <MathTex key={i} tex={tex} block className="!my-0.5 py-0.5" />
      ))}
    </div>
    {footer && (
      <div className="pt-1.5 border-t border-indigo-500/20 text-[11px] font-semibold">
        {footer}
      </div>
    )}
  </div>
);

/* ---------------- KaTeX formatting helpers ---------------- */

/** Number formatted for KaTeX (keeps the minus sign proper). */
export function texNum(v: number, decimals = 2): string {
  return fmtNum(v, decimals);
}

/** Number wrapped in parentheses when negative, for products like 3·(−2). */
export function texNumP(v: number, decimals = 2): string {
  const s = fmtNum(v, decimals);
  return s.startsWith('-') ? `(${s})` : s;
}

/** Column vector \begin{bmatrix} … \end{bmatrix}. */
export function texCol(v: readonly number[], decimals = 2): string {
  return `\\begin{bmatrix} ${v.map((x) => fmtNum(x, decimals)).join(' \\\\ ')} \\end{bmatrix}`;
}

/** Matrix as bmatrix; with `augmentAt`, an augmented [A | b] array with a bar before that column. */
export function texMat(
  M: readonly (readonly number[])[],
  decimals = 2,
  augmentAt?: number
): string {
  const rows = M.map((row) => row.map((x) => fmtNum(x, decimals)).join(' & ')).join(' \\\\ ');
  if (augmentAt === undefined) return `\\begin{bmatrix} ${rows} \\end{bmatrix}`;
  const n = M[0]?.length ?? 0;
  const spec = 'c'.repeat(augmentAt) + '|' + 'c'.repeat(n - augmentAt);
  return `\\left[\\begin{array}{${spec}} ${rows} \\end{array}\\right]`;
}
