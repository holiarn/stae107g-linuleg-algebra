import React, { useEffect, useState } from 'react';
import { BookOpenCheck, ChevronDown, Eye, EyeOff, ListChecks, ShieldCheck, Lightbulb, BookMarked } from 'lucide-react';
import { MathTex, MathText } from './MathTex';
import type { ExamExample, ExamStep } from '../data/examExamples';

interface WorkedExamExamplesProps {
  examples: ExamExample[];
  className?: string;
}

/**
 * Interactive, progressively revealed walkthroughs of past STÆ107G exam problems.
 * Steps stay hidden until requested so the student can try on paper first; the final
 * step is always the manual verification check.
 */
export const WorkedExamExamples: React.FC<WorkedExamExamplesProps> = ({ examples, className = '' }) => {
  const [selected, setSelected] = useState(0);
  const [revealed, setRevealed] = useState(0);

  const example = examples[Math.min(selected, examples.length - 1)];

  // Hide the solution again whenever the student switches problem.
  useEffect(() => {
    setRevealed(0);
  }, [example?.id]);

  if (!example) return null;

  const totalSteps = example.steps.length + 1; // + verification
  const allShown = revealed >= totalSteps;

  return (
    <div
      className={`rounded-xl border border-indigo-500/30 bg-white/95 dark:bg-slate-950/80 p-4 sm:p-5 space-y-4 ${className}`}
    >
      <div className="flex items-start gap-2.5">
        <BookOpenCheck className="h-5 w-5 mt-0.5 shrink-0 text-indigo-600 dark:text-indigo-400" />
        <div>
          <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">Leyst dæmi af eldri lokaprófum</h3>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Reyndu fyrst sjálf(ur) á blaði — opnaðu svo lausnina skref fyrir skref.
          </p>
        </div>
      </div>

      {examples.length > 1 && (
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Veldu prófdæmi">
          {examples.map((ex, i) => {
            const active = ex.id === example.id;
            return (
              <button
                key={ex.id}
                role="tab"
                aria-selected={active}
                onClick={() => setSelected(i)}
                className={`rounded-full border px-3 py-1 text-[11px] sm:text-xs font-bold leading-tight transition ${
                  active
                    ? 'border-indigo-500 bg-indigo-600 text-white shadow-sm'
                    : 'border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 hover:border-indigo-400'
                }`}
              >
                {ex.pillLabel}
              </button>
            );
          })}
        </div>
      )}

      {/* Problem statement */}
      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 p-3.5 sm:p-4 space-y-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="rounded-md border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold text-amber-800 dark:text-amber-300">
            {example.source}
          </span>
          <span className="rounded-md border border-indigo-500/30 bg-indigo-500/10 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
            <MathText text={example.focus} />
          </span>
        </div>
        <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-200">
          <MathText text={example.statement} />
        </p>
        {example.statementTex?.map((tex, i) => (
          <MathTex key={i} tex={tex} block className="text-slate-900 dark:text-slate-100" />
        ))}
        {example.parts && (
          <ul className="space-y-1 text-sm text-slate-800 dark:text-slate-200">
            {example.parts.map((part, i) => (
              <li key={i}>
                <MathText text={part} />
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-2">
        {!allShown && (
          <button
            onClick={() => setRevealed((n) => Math.min(totalSteps, n + 1))}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 px-3 py-1.5 text-xs font-bold text-white shadow-sm transition"
          >
            <ChevronDown className="h-3.5 w-3.5" />
            Sýna næsta skref ({revealed + 1}/{totalSteps})
          </button>
        )}
        {!allShown && (
          <button
            onClick={() => setRevealed(totalSteps)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/40 bg-indigo-500/10 hover:bg-indigo-500/20 px-3 py-1.5 text-xs font-bold text-indigo-700 dark:text-indigo-300 transition"
          >
            <Eye className="h-3.5 w-3.5" />
            Sýna alla lausn
          </button>
        )}
        {revealed > 0 && (
          <button
            onClick={() => setRevealed(0)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-slate-400 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 transition"
          >
            <EyeOff className="h-3.5 w-3.5" />
            Fela lausn
          </button>
        )}
        <span className="ml-auto text-[11px] font-semibold text-slate-500 dark:text-slate-400">
          {revealed}/{totalSteps} skref sýnileg
        </span>
      </div>

      {revealed === 0 && (
        <div className="rounded-lg border border-dashed border-slate-300 dark:border-slate-700 px-3 py-3 text-center text-xs text-slate-500 dark:text-slate-400">
          Lausnin er falin. Spreyttu þig á dæminu og opnaðu svo fyrsta skrefið.
        </div>
      )}

      {revealed > 0 && (
        <ol className="space-y-2.5">
          {example.steps.slice(0, revealed).map((step, i) => (
            <StepCard key={`${example.id}-${i}`} step={step} index={i} />
          ))}
          {allShown && (
            <li className="rounded-lg border border-emerald-500/40 bg-emerald-500/[0.08] p-3.5 space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-[11px] font-bold text-white">
                  {totalSteps}
                </span>
                <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <span className="text-sm font-extrabold text-emerald-800 dark:text-emerald-300">Sannreyning á prófi</span>
              </div>
              <p className="text-xs sm:text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                <MathText text={example.verification.text} />
              </p>
              {example.verification.tex.map((tex, i) => (
                <MathTex key={i} tex={tex} block className="text-slate-900 dark:text-slate-100" />
              ))}
              <p className="flex items-start gap-1.5 border-t border-emerald-500/25 pt-2 text-[11px] sm:text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                <ListChecks className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                <span>
                  Regla í STÆ107G: rangt svar án sannreyningar kostar aukastig. Taktu 30 sekúndur í athugunina — hún grípur
                  flestar reiknivillur.
                </span>
              </p>
            </li>
          )}
        </ol>
      )}
    </div>
  );
};

const StepCard: React.FC<{ step: ExamStep; index: number }> = ({ step, index }) => (
  <li className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-3.5 space-y-1.5">
    <div className="flex items-center gap-2">
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-[11px] font-bold text-white">
        {index + 1}
      </span>
      <span className="text-sm font-bold text-slate-900 dark:text-white">
        <MathText text={step.title} />
      </span>
    </div>
    {step.text && (
      <p className="text-xs sm:text-sm leading-relaxed text-slate-700 dark:text-slate-300">
        <MathText text={step.text} />
      </p>
    )}
    {step.tex?.map((tex, i) => (
      <MathTex key={i} tex={tex} block className="text-slate-900 dark:text-slate-100" />
    ))}
    {step.tip && (
      <div
        className={`flex items-start gap-1.5 rounded-md border px-2.5 py-1.5 text-[11px] sm:text-xs leading-relaxed ${
          step.tip.kind === 'exam'
            ? 'border-amber-500/35 bg-amber-500/10 text-amber-900 dark:text-amber-200'
            : 'border-sky-500/35 bg-sky-500/10 text-sky-900 dark:text-sky-200'
        }`}
      >
        {step.tip.kind === 'exam' ? (
          <Lightbulb className="h-3.5 w-3.5 mt-0.5 shrink-0" />
        ) : (
          <BookMarked className="h-3.5 w-3.5 mt-0.5 shrink-0" />
        )}
        <span>
          <strong className="font-bold">{step.tip.kind === 'exam' ? 'Prófábending: ' : 'Setning: '}</strong>
          <MathText text={step.tip.text} />
        </span>
      </div>
    )}
  </li>
);

export default WorkedExamExamples;
