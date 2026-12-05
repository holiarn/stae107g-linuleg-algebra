import React, { useState, useEffect, useMemo } from 'react';
import {
  CheckCircle2,
  Lightbulb,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  PenTool,
  RotateCcw,
  Sparkles,
  Check,
  X,
  Eye,
  Compass,
} from 'lucide-react';
import { MathTex, MathText } from './MathTex';
import { WorkshopVisuals } from './WorkshopVisuals';
import {
  WorkshopSpec,
  WorkshopSubPart,
  SelfCheckResult,
  isWorkshopProblemSolved,
  countSolvedCoreProblems,
  getAllWorkshopSubpartIds,
} from '../data/workshops';

interface SubPartCardProps {
  subPart: WorkshopSubPart;
  isSolved: boolean;
  solutionOpen: boolean;
  onToggleSolution: () => void;
  onMarkSolved: (subPartId: string) => void;
}

const SubPartCard: React.FC<SubPartCardProps> = ({
  subPart,
  isSolved,
  solutionOpen,
  onToggleSolution,
  onMarkSolved,
}) => {
  const [hintsShown, setHintsShown] = useState<0 | 1 | 2 | 3>(0);
  const [inputValue, setInputValue] = useState('');
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<SelfCheckResult | null>(
    null
  );
  const sc = subPart.selfCheck;

  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (sc.kind !== 'text') return;
    const res = sc.validate(inputValue);
    setFeedback(res);
    if (res.ok) {
      onMarkSolved(subPart.id);
    }
  };

  const handleChoiceSelect = (idx: number) => {
    if (sc.kind !== 'choice') return;
    setSelectedChoice(idx);
    const ok = idx === sc.correctIndex;
    setFeedback({
      ok,
      feedback: ok ? sc.successMsg : sc.errorFeedback,
    });
    if (ok) {
      onMarkSolved(subPart.id);
    }
  };

  const revealNextHint = () => {
    setHintsShown((h) => (h < 3 ? ((h + 1) as 0 | 1 | 2 | 3) : h));
  };

  const hintCards: Array<{ tier: string; body: string }> = [
    { tier: 'Vísbending 1 · Hugmynd', body: subPart.hints.idea },
    { tier: 'Vísbending 2 · Uppsetning', body: subPart.hints.setup },
    { tier: 'Vísbending 3 · Millitékk', body: subPart.hints.checkpoint },
  ];

  return (
    <div
      className={`rounded-2xl border p-4 sm:p-5 space-y-4 transition ${
        isSolved
          ? 'border-emerald-500/45 bg-emerald-500/[0.04] dark:bg-emerald-500/[0.06]'
          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80'
      }`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center rounded-lg bg-indigo-500/15 px-2.5 py-0.5 text-xs font-bold text-indigo-700 dark:text-indigo-300 border border-indigo-500/30">
          {subPart.label}
        </span>

        {isSolved && (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>✓ Leyst</span>
          </span>
        )}
      </div>

      {/* Question */}
      <p className="text-sm sm:text-base font-medium leading-relaxed text-slate-900 dark:text-slate-100">
        <MathText text={subPart.question} />
      </p>

      {/* Self-Check Box ("Tékka mitt svar") */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 p-3.5 space-y-3">
        <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
          <MathText text={subPart.selfCheck.prompt} />
        </div>

        {sc.kind === 'text' ? (
          <form onSubmit={handleTextSubmit} className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder={sc.placeholder}
              className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs sm:text-sm font-mono text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-indigo-500"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs sm:text-sm font-bold text-white hover:bg-indigo-500 transition shrink-0"
            >
              <Check className="h-4 w-4" />
              <span>Tékka mitt svar</span>
            </button>
          </form>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {sc.options.map((opt, idx) => {
              const isSelected = selectedChoice === idx;
              const isRight = idx === sc.correctIndex;
              let btnStyle =
                'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-indigo-400 text-slate-800 dark:text-slate-200';
              if (isSelected) {
                btnStyle = isRight
                  ? 'border-emerald-500 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 font-semibold'
                  : 'border-rose-500 bg-rose-500/15 text-rose-800 dark:text-rose-200';
              }
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleChoiceSelect(idx)}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs sm:text-sm transition overflow-x-auto ${btnStyle}`}
                >
                  <span>
                    <MathText text={opt} />
                  </span>
                  {isSelected && isRight && (
                    <Check className="h-4 w-4 shrink-0 text-emerald-500" />
                  )}
                  {isSelected && !isRight && (
                    <X className="h-4 w-4 shrink-0 text-rose-500" />
                  )}
                </button>
              );
            })}
          </div>
        )}

        {feedback && (
          <div
            className={`rounded-lg border px-3 py-2 text-xs sm:text-sm leading-relaxed ${
              feedback.ok
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200'
                : 'border-amber-500/40 bg-amber-500/10 text-amber-900 dark:text-amber-200'
            }`}
          >
            <MathText text={feedback.feedback} />
          </div>
        )}
      </div>

      {/* Action Bar: 3-Level Progressive Hint Ladder + Collapsed Solution Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <button
          type="button"
          onClick={revealNextHint}
          disabled={hintsShown >= 3}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
            hintsShown >= 3
              ? 'border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800/50 text-slate-400 cursor-default'
              : 'border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300 hover:bg-amber-500/20'
          }`}
        >
          <Lightbulb className="h-3.5 w-3.5 text-amber-500" />
          <span>Fá vísbendingu ({hintsShown}/3)</span>
        </button>

        <button
          type="button"
          onClick={onToggleSolution}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700 transition"
        >
          <Eye className="h-3.5 w-3.5 opacity-75" />
          <span>Sýna lausn & sannreyningu</span>
          {solutionOpen ? (
            <ChevronUp className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" />
          )}
        </button>
      </div>

      {/* Progressive Hint Stack */}
      {hintsShown > 0 && (
        <div className="space-y-2">
          {hintCards.slice(0, hintsShown).map((h, i) => (
            <div
              key={i}
              className="rounded-xl border border-amber-500/30 bg-amber-500/[0.07] px-3.5 py-2.5 text-xs sm:text-sm space-y-1"
            >
              <div className="text-[11px] font-bold text-amber-700 dark:text-amber-300">
                {h.tier}
              </div>
              <p className="text-slate-800 dark:text-slate-200 leading-relaxed">
                <MathText text={h.body} />
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Collapsible Final Solution & Verification Drawer */}
      {solutionOpen && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/80 p-4 space-y-3">
          <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
            Útreikningur skref fyrir skref:
          </div>

          <ul className="space-y-1.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300 list-disc pl-4">
            {subPart.solutionSteps.map((step, idx) => (
              <li key={idx}>
                <MathText text={step} />
              </li>
            ))}
          </ul>

          {subPart.solutionTex && (
            <div className="rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2.5 text-center overflow-x-auto">
              <MathTex tex={subPart.solutionTex} block />
            </div>
          )}

          <div className="rounded-lg border border-emerald-500/35 bg-emerald-500/10 p-3 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
              <ShieldCheck className="h-4 w-4" />
              <span>Sannreyning á prófi:</span>
            </div>
            <div className="overflow-x-auto text-center">
              <MathTex tex={subPart.verificationTex} block />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export interface WorkshopViewProps {
  workshop: WorkshopSpec;
  dark: boolean;
  completedSubparts: Record<string, boolean>;
  onCompleteSubpart: (subpartId: string) => void;
  onResetWorkshop: (subpartIds: string[]) => void;
}

export const WorkshopView: React.FC<WorkshopViewProps> = ({
  workshop,
  dark,
  completedSubparts,
  onCompleteSubpart,
  onResetWorkshop,
}) => {
  const [selectedProblemId, setSelectedProblemId] = useState<string>(
    workshop.problems[0]?.id ?? ''
  );
  const [showBonus, setShowBonus] = useState<boolean>(false);
  const [confirmReset, setConfirmReset] = useState<boolean>(false);
  const [openSolutions, setOpenSolutions] = useState<Record<string, boolean>>({});

  // Reset to Dæmi 1 when switching between workshops
  useEffect(() => {
    setSelectedProblemId(workshop.problems[0]?.id ?? '');
    setShowBonus(false);
    setConfirmReset(false);
    setOpenSolutions({});
  }, [workshop.id, workshop.problems]);

  const revealedParts = useMemo(() => {
    const map: Record<string, boolean> = {};
    for (const k of Object.keys(completedSubparts)) {
      if (completedSubparts[k]) map[k] = true;
    }
    for (const k of Object.keys(openSolutions)) {
      if (openSolutions[k]) map[k] = true;
    }
    return map;
  }, [completedSubparts, openSolutions]);

  const hasBonus = workshop.problems.some((p) => p.isBonus);
  const visibleProblems = workshop.problems.filter(
    (p) => !p.isBonus || showBonus
  );

  const activeProblem =
    visibleProblems.find((p) => p.id === selectedProblemId) ??
    visibleProblems[0];

  if (!activeProblem) return null;

  const { done: coreDone, total: coreTotal } = countSolvedCoreProblems(
    workshop,
    completedSubparts
  );

  return (
    <div className="mx-auto w-full max-w-[1680px] px-4 sm:px-6 py-5 space-y-5">
      {/* Header + Progress + Top Problem Pill Bar */}
      <header className="space-y-3 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-lg bg-indigo-500/15 px-2.5 py-0.5 text-xs font-bold text-indigo-700 dark:text-indigo-300 border border-indigo-500/30">
                <PenTool className="h-3.5 w-3.5" />
                <span>{workshop.title}</span>
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-bold border ${
                  coreDone === coreTotal
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/35'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                {coreDone} / {coreTotal} dæmi kláruð
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              {workshop.title}: {workshop.subtitle}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-3xl">
              <MathText text={workshop.description} />
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {hasBonus && (
              <button
                type="button"
                onClick={() => {
                  const next = !showBonus;
                  setShowBonus(next);
                  if (!next && activeProblem.isBonus) {
                    setSelectedProblemId(workshop.problems[0]?.id ?? '');
                  }
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                  showBonus
                    ? 'border-amber-500/50 bg-amber-500/15 text-amber-800 dark:text-amber-300'
                    : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-amber-400'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                <span>Sýna bónusdæmi (Fibonacci)</span>
              </button>
            )}

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-rose-500 transition"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Endurstilla vinnustofu</span>
              </button>
            ) : (
              <div className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/50 bg-rose-500/10 px-2.5 py-1 text-xs">
                <span className="font-bold text-rose-700 dark:text-rose-300">
                  Hreinsa svör?
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onResetWorkshop(getAllWorkshopSubpartIds(workshop));
                    setConfirmReset(false);
                  }}
                  className="rounded-lg bg-rose-600 px-2 py-0.5 font-bold text-white"
                >
                  Já
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-0.5 font-semibold text-slate-700 dark:text-slate-200"
                >
                  Nei
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Top Problem Pill Bar */}
        <div
          className="flex flex-wrap items-center gap-2"
          role="tablist"
          aria-label="Velja dæmi í vinnustofu"
        >
          {visibleProblems.map((prob) => {
            const active = prob.id === activeProblem.id;
            const solved = isWorkshopProblemSolved(prob, completedSubparts);
            return (
              <button
                key={prob.id}
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedProblemId(prob.id)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${
                  active
                    ? 'bg-indigo-600 text-white border-indigo-500 shadow-xs'
                    : solved
                    ? 'border-emerald-500/45 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 hover:border-emerald-400'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-indigo-400'
                }`}
              >
                {solved && (
                  <CheckCircle2
                    className={`h-3.5 w-3.5 ${
                      active ? 'text-emerald-200' : 'text-emerald-500'
                    }`}
                  />
                )}
                <span>{prob.pillLabel}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* 2-Column Socratic Tutor Cockpit Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN (7/12): Problem Statement + Interactive Sub-Parts */}
        <div className="lg:col-span-7 space-y-4">
          {/* Problem Statement Card */}
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/85 p-5 shadow-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-xs font-bold text-slate-700 dark:text-slate-300">
                {activeProblem.sourceTag}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 dark:text-amber-300 border border-amber-500/30">
                <PenTool className="h-3 w-3" />
                <span>Reiknaðu á blaði fyrst — engin reiknivél</span>
              </span>
            </div>

            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              <MathText text={activeProblem.title} />
            </h2>

            <p className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-slate-200">
              <MathText text={activeProblem.statement} />
            </p>

            {activeProblem.statementTex && activeProblem.statementTex.length > 0 && (
              <div className="rounded-xl bg-slate-50 dark:bg-slate-950/90 border border-slate-200 dark:border-slate-800 px-4 py-3 text-center overflow-x-auto space-y-1">
                {activeProblem.statementTex.map((tex, idx) => (
                  <MathTex key={idx} tex={tex} block />
                ))}
              </div>
            )}
          </section>

          {/* Sub-Part Cards */}
          <div className="space-y-4">
            {activeProblem.subParts.map((sp) => (
              <SubPartCard
                key={sp.id}
                subPart={sp}
                isSolved={Boolean(completedSubparts[sp.id])}
                solutionOpen={Boolean(openSolutions[sp.id])}
                onToggleSolution={() =>
                  setOpenSolutions((prev) => ({
                    ...prev,
                    [sp.id]: !prev[sp.id],
                  }))
                }
                onMarkSolved={onCompleteSubpart}
              />
            ))}
          </div>
        </div>

        {/* RIGHT COLUMN (5/12): Sticky Visual Tutor Companion */}
        <aside className="lg:col-span-5 lg:sticky lg:top-16 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/85 p-4 sm:p-5 shadow-xs space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-indigo-600 dark:text-indigo-400">
            <Compass className="h-4 w-4" />
            <span>Sjónrænn hjálparkennari</span>
          </div>

          <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
            <MathText text={activeProblem.visualTitle} />
          </h3>

          <WorkshopVisuals
            visualId={activeProblem.visualId}
            dark={dark}
            revealedParts={revealedParts}
          />

          <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400 pt-1 border-t border-slate-200 dark:border-slate-800">
            <MathText text={activeProblem.visualCaption} />
          </p>
        </aside>
      </div>
    </div>
  );
};

export default WorkshopView;
