import React, { useState, useEffect } from 'react';
import {
  Target,
  CheckCircle2,
  Lightbulb,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import { MathText } from './MathTex';

export interface MicroChallenge {
  id: string;
  title: string;
  description: string;
  hint?: string;
  completed: boolean;
}

export interface ChallengeHUDProps {
  challenges: MicroChallenge[];
  className?: string;
}

export const ChallengeHUD: React.FC<ChallengeHUDProps> = ({
  challenges,
  className = '',
}) => {
  const [activeIdx, setActiveIdx] = useState<number>(() => {
    const firstUnsolved = challenges.findIndex((c) => !c.completed);
    return firstUnsolved >= 0 ? firstUnsolved : 0;
  });
  const [showHint, setShowHint] = useState(false);

  // Reset hint when switching active challenge
  useEffect(() => {
    setShowHint(false);
  }, [activeIdx]);

  // Keep index valid if challenge list changes
  const safeIdx = Math.min(activeIdx, Math.max(0, challenges.length - 1));
  const current = challenges[safeIdx];
  if (!current) return null;

  const solvedCount = challenges.filter((c) => c.completed).length;
  const allDone = solvedCount === challenges.length;

  const handleNext = () => {
    setActiveIdx((prev) => (prev + 1) % challenges.length);
  };

  return (
    <div
      className={`rounded-xl border transition-all duration-300 px-3.5 py-2.5 ${
        current.completed
          ? 'border-emerald-500/50 bg-emerald-500/10 dark:bg-emerald-500/[0.12] shadow-xs shadow-emerald-500/10'
          : 'border-indigo-500/30 bg-indigo-500/[0.06] dark:bg-indigo-500/[0.08]'
      } ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        {/* Left: Badge + clickable progress dots */}
        <div className="flex items-center gap-2 shrink-0">
          <span
            className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-bold ${
              current.completed
                ? 'bg-emerald-600 text-white'
                : 'bg-indigo-600 text-white'
            }`}
          >
            {current.completed ? (
              <CheckCircle2 className="h-3.5 w-3.5" />
            ) : (
              <Target className="h-3.5 w-3.5" />
            )}
            <span>
              Áskorun {safeIdx + 1}/{challenges.length}
            </span>
          </span>

          <div
            className="flex items-center gap-1.5"
            role="tablist"
            aria-label="Velja ör-áskorun"
          >
            {challenges.map((ch, idx) => {
              const isSelected = idx === safeIdx;
              return (
                <button
                  key={ch.id}
                  onClick={() => setActiveIdx(idx)}
                  title={`Áskorun ${idx + 1}: ${ch.title}`}
                  className={`h-2.5 w-2.5 rounded-full transition-all ${
                    ch.completed
                      ? 'bg-emerald-500'
                      : isSelected
                      ? 'bg-indigo-500'
                      : 'bg-slate-300 dark:bg-slate-700 hover:bg-slate-400'
                  } ${
                    isSelected
                      ? 'ring-2 ring-offset-1 ring-offset-white dark:ring-offset-slate-950 ring-indigo-500 scale-110'
                      : ''
                  }`}
                />
              );
            })}
          </div>
        </div>

        {/* Center: Clear Icelandic goal text */}
        <div className="flex-1 min-w-[200px] text-xs sm:text-[13px] leading-snug text-slate-800 dark:text-slate-100">
          {current.completed && (
            <span className="mr-1.5 inline-flex items-center gap-0.5 rounded bg-emerald-500/20 px-1.5 py-0.5 text-[11px] font-extrabold text-emerald-700 dark:text-emerald-300">
              ✓ Náðist!
            </span>
          )}
          <MathText text={current.description} />
        </div>

        {/* Right: Hint toggle + Next button */}
        <div className="flex items-center gap-1.5 shrink-0">
          {current.hint && (
            <button
              onClick={() => setShowHint((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                showHint
                  ? 'border-amber-500/60 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                  : 'border-slate-300 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 text-slate-600 dark:text-slate-300 hover:border-amber-400'
              }`}
            >
              <Lightbulb className="h-3.5 w-3.5 text-amber-500" />
              <span>Vísbending</span>
            </button>
          )}

          <button
            onClick={handleNext}
            className={`inline-flex items-center gap-0.5 rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
              current.completed && !allDone
                ? 'bg-emerald-600 text-white hover:bg-emerald-500 shadow-xs'
                : 'border border-slate-300 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 text-slate-700 dark:text-slate-200 hover:border-indigo-400'
            }`}
          >
            <span>
              {current.completed && !allDone ? 'Næsta áskorun' : 'Næsta'}
            </span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* 1-Line Hint Popover */}
      {showHint && current.hint && (
        <div className="mt-2 pt-2 border-t border-amber-500/25 flex items-center gap-2 text-xs text-amber-800 dark:text-amber-200">
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-500" />
          <MathText text={current.hint} />
        </div>
      )}
    </div>
  );
};

export default ChallengeHUD;
