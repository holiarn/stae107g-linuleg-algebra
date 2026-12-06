import React, { useState } from 'react';
import {
  Sun,
  Moon,
  CheckCircle2,
  BookOpen,
  Layers,
  GraduationCap,
  LayoutDashboard,
  PenTool,
  RotateCcw,
  X,
  PanelLeftClose,
  ArrowLeftRight,
} from 'lucide-react';
import { NavViewId, ProgressState } from '../hooks/useProgress';
import { MODULES_META, MODULE_GROUPS, ModuleMeta } from '../data/modulesMeta';
import { WORKSHOPS, countSolvedCoreProblems } from '../data/workshops';

// Module metadata lives in src/data/modulesMeta.ts (single source of truth);
// re-exported here so existing imports keep working.
export { MODULES_META } from '../data/modulesMeta';
export type { ModuleMeta } from '../data/modulesMeta';

export interface TotalProgressStats {
  challengesDone: number;
  challengesMax: number;
  moduleQuizzesDone: number;
  moduleQuizzesMax: number;
  verifyDone: number;
  verifyMax: number;
  finalBankDone: number;
  finalBankMax: number;
  earnedPoints: number;
  maxPoints: number;
  pct: number;
}

export function computeTotalProgress(progress: ProgressState): TotalProgressStats {
  let challengesDone = 0;
  let challengesMax = 0;
  let moduleQuizzesDone = 0;
  let moduleQuizzesMax = 0;

  for (const mod of MODULES_META) {
    if (mod.capstone) continue;
    challengesMax += mod.challengeIds.length;
    for (const cid of mod.challengeIds) {
      if (progress.completedChallenges[cid]) challengesDone++;
    }
    moduleQuizzesMax += mod.quizTotal;
    const q = progress.quizScores[mod.id];
    if (q) moduleQuizzesDone += q.correct;
  }

  const verifyMax = 6;
  const verifyDone = progress.verificationDeck?.correct ?? 0;
  const finalBankMax = 20;
  const finalBankDone = progress.finalExamPractice?.correct ?? 0;

  const earnedPoints =
    challengesDone + moduleQuizzesDone + verifyDone + finalBankDone;
  const maxPoints =
    challengesMax + moduleQuizzesMax + verifyMax + finalBankMax;
  const pct = maxPoints > 0 ? Math.round((earnedPoints / maxPoints) * 100) : 0;

  return {
    challengesDone,
    challengesMax,
    moduleQuizzesDone,
    moduleQuizzesMax,
    verifyDone,
    verifyMax,
    finalBankDone,
    finalBankMax,
    earnedPoints,
    maxPoints,
    pct,
  };
}

export interface SidebarProps {
  progress: ProgressState;
  onSelectView: (id: NavViewId) => void;
  onToggleTheme: () => void;
  onResetProgress: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  progress,
  onSelectView,
  onToggleTheme,
  onResetProgress,
  mobileOpen,
  onCloseMobile,
  collapsed,
  onToggleCollapse,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  const stats = computeTotalProgress(progress);

  const renderModuleButton = (mod: ModuleMeta) => {
    const isActive = progress.activeModule === mod.id;
    const doneChallenges = mod.challengeIds.filter(
      (cid) => progress.completedChallenges[cid]
    ).length;
    const quiz = progress.quizScores[mod.id];

    const isFullyDone = mod.capstone
      ? stats.verifyDone === stats.verifyMax &&
        stats.finalBankDone === stats.finalBankMax
      : doneChallenges === mod.challengeIds.length &&
        quiz?.correct === mod.quizTotal;

    return (
      <button
        key={mod.id}
        onClick={() => {
          onSelectView(mod.id);
          onCloseMobile();
        }}
        className={`group w-full text-left rounded-xl p-3 transition-all border ${
          isActive
            ? 'bg-indigo-600/15 dark:bg-indigo-500/15 border-indigo-500/60 shadow-xs'
            : 'border-transparent hover:bg-slate-200/60 dark:hover:bg-slate-800/60'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                isActive
                  ? 'bg-indigo-600 text-white'
                  : mod.capstone
                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                  : 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border border-indigo-500/25'
              }`}
            >
              {mod.number}
            </span>
            <span
              className={`text-sm font-semibold leading-tight ${
                isActive
                  ? 'text-indigo-700 dark:text-indigo-300'
                  : 'text-slate-800 dark:text-slate-200'
              }`}
            >
              {mod.title}
            </span>
          </div>

          {isFullyDone && (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500 mt-0.5" />
          )}
        </div>

        <p className="mt-1 pl-8 text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
          <span className="font-semibold text-slate-600 dark:text-slate-300">{mod.chapter}</span>
          {' · '}
          {mod.subtitle}
        </p>

        <div className="mt-2 pl-8 flex items-center gap-2.5 text-[11px] text-slate-500 dark:text-slate-400">
          {mod.capstone ? (
            <>
              <span
                className={
                  stats.verifyDone === stats.verifyMax
                    ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                    : ''
                }
              >
                Villuleit: {stats.verifyDone}/{stats.verifyMax}
              </span>
              <span>·</span>
              <span
                className={
                  stats.finalBankDone === stats.finalBankMax
                    ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                    : ''
                }
              >
                Banki: {stats.finalBankDone}/{stats.finalBankMax}
              </span>
            </>
          ) : (
            <>
              <span
                className={
                  doneChallenges === mod.challengeIds.length
                    ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                    : ''
                }
              >
                Áskoranir: {doneChallenges}/{mod.challengeIds.length}
              </span>
              <span>·</span>
              <span
                className={
                  quiz && quiz.correct === mod.quizTotal
                    ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                    : ''
                }
              >
                Próf: {quiz ? `${quiz.correct}/${mod.quizTotal}` : `0/${mod.quizTotal}`}
              </span>
            </>
          )}
        </div>
      </button>
    );
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-slate-100/95 dark:bg-slate-900/95 border-r border-slate-200 dark:border-slate-800">
      {/* Brand Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
        <button
          onClick={() => {
            onSelectView('overview');
            onCloseMobile();
          }}
          className="flex items-center gap-2.5 text-left"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-md shadow-indigo-600/25">
            <BookOpen className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-bold tracking-tight text-slate-900 dark:text-white">
                STÆ107G
              </span>
              <span className="rounded bg-indigo-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-600 dark:text-indigo-300">
                HÍ
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Línuleg algebra · Prófavefur
            </p>
          </div>
        </button>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onToggleCollapse}
            title="Fela hliðarstiku (⌘B)"
            aria-label="Fela hliðarstiku"
            className="hidden lg:inline-flex rounded-lg p-1.5 text-slate-500 hover:bg-slate-200 dark:text-slate-400 dark:hover:bg-slate-800 transition"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>

          <button
            onClick={onCloseMobile}
            className="lg:hidden rounded-lg p-1.5 text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800"
            aria-label="Loka valmynd"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Overall Progress */}
      <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center justify-between text-xs mb-1.5">
          <span className="font-semibold text-slate-700 dark:text-slate-300">
            Heildarframvinda (Allir 6 módúlar)
          </span>
          <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
            {stats.pct}%
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-500 transition-all duration-500"
            style={{ width: `${stats.pct}%` }}
          />
        </div>
        <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
          {stats.earnedPoints} af {stats.maxPoints} markmiðum og prófspurningum lokið
        </p>
      </div>

      {/* Navigation List */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {/* Overview Home Item */}
        <div>
          <button
            onClick={() => {
              onSelectView('overview');
              onCloseMobile();
            }}
            className={`w-full flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-bold border transition ${
              progress.activeModule === 'overview'
                ? 'bg-indigo-600/15 dark:bg-indigo-500/15 border-indigo-500/60 text-indigo-700 dark:text-indigo-300 shadow-xs'
                : 'border-transparent text-slate-700 dark:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800/60'
            }`}
          >
            <LayoutDashboard className="h-4 w-4 text-indigo-500" />
            <span>Yfirlit & Prófundirbúningur</span>
          </button>
        </div>

        {MODULE_GROUPS.map((group) => {
          const Icon = group.id === 'finalPrep' ? GraduationCap : Layers;
          return (
            <div key={group.id}>
              <div
                className={`px-2 mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider ${
                  group.id === 'finalPrep'
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-indigo-600 dark:text-indigo-400'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{group.label}</span>
              </div>
              <div className="space-y-1.5">
                {MODULES_META.filter((m) => m.group === group.id).map(renderModuleButton)}
              </div>
            </div>
          );
        })}

        {/* Vinnustofur (Socratic Walkthroughs) */}
        <div>
          <div className="px-2 mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
            <PenTool className="h-3.5 w-3.5" />
            <span>VINNUSTOFUR (LEIÐSÖGN)</span>
          </div>
          <div className="space-y-1.5">
            {WORKSHOPS.map((ws) => {
              const isActive = progress.activeModule === ws.id;
              const { done, total } = countSolvedCoreProblems(
                ws,
                progress.completedWorkshopSubparts
              );
              const isDone = done === total;

              return (
                <button
                  key={ws.id}
                  onClick={() => {
                    onSelectView(ws.id);
                    onCloseMobile();
                  }}
                  className={`group w-full text-left rounded-xl p-3 transition-all border ${
                    isActive
                      ? 'bg-indigo-600/15 dark:bg-indigo-500/15 border-indigo-500/60 shadow-xs'
                      : 'border-transparent hover:bg-slate-200/60 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold ${
                          isActive
                            ? 'bg-indigo-600 text-white'
                            : 'bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30'
                        }`}
                      >
                        {ws.number}
                      </span>
                      <span
                        className={`text-sm font-semibold leading-tight ${
                          isActive
                            ? 'text-indigo-700 dark:text-indigo-300'
                            : 'text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        {ws.title}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-mono font-bold ${
                          isDone
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {done}/{total}
                      </span>
                      {isDone && (
                        <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                      )}
                    </div>
                  </div>

                  <p className="mt-1 pl-8 text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                    {ws.subtitle}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Aukaefni (Deep Dive Studio) */}
        <div>
          <div className="px-2 mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-violet-600 dark:text-violet-400">
            <ArrowLeftRight className="h-3.5 w-3.5" />
            <span>AUKAEFNI (DJÚPKÖFUN)</span>
          </div>
          <div className="space-y-1.5">
            {(() => {
              const isActive = progress.activeModule === 'extra_injsurj';
              const drillCorrect = progress.injSurjDrill?.correct ?? 0;
              const drillDone = drillCorrect === 6;

              return (
                <button
                  onClick={() => {
                    onSelectView('extra_injsurj');
                    onCloseMobile();
                  }}
                  className={`group w-full text-left rounded-xl p-3 transition-all border ${
                    isActive
                      ? 'bg-violet-600/15 dark:bg-violet-500/15 border-violet-500/60 shadow-xs'
                      : 'border-transparent hover:bg-slate-200/60 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                          isActive
                            ? 'bg-violet-600 text-white'
                            : 'bg-violet-500/15 text-violet-700 dark:text-violet-300 border border-violet-500/30'
                        }`}
                      >
                        <ArrowLeftRight className="h-3.5 w-3.5" />
                      </span>
                      <span
                        className={`text-sm font-semibold leading-tight ${
                          isActive
                            ? 'text-violet-700 dark:text-violet-300'
                            : 'text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        Eintæk &amp; Átæk föll
                      </span>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-mono font-bold ${
                          drillDone
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {drillCorrect}/6
                      </span>
                      {drillDone && (
                        <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                      )}
                    </div>
                  </div>

                  <p className="mt-1 pl-8 text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                    Myndræn kennsla, vendistök &amp; æfingar
                  </p>
                </button>
              );
            })()}
          </div>
        </div>
      </div>

      {/* Footer Controls */}
      <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
        {confirmReset && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-2.5 text-xs space-y-2">
            <p className="font-bold text-rose-800 dark:text-rose-200">
              Endurstilla alla framvindu?
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  onResetProgress();
                  setConfirmReset(false);
                }}
                className="flex-1 rounded-lg bg-rose-600 py-1 font-bold text-white hover:bg-rose-500"
              >
                Já
              </button>
              <button
                onClick={() => setConfirmReset(false)}
                className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 py-1 font-semibold text-slate-700 dark:text-slate-200"
              >
                Hætta við
              </button>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between gap-2">
          <button
            onClick={onToggleTheme}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800/90 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
          >
            {progress.theme === 'dark' ? (
              <>
                <Sun className="h-4 w-4 text-amber-400" />
                <span>Ljóst þema</span>
              </>
            ) : (
              <>
                <Moon className="h-4 w-4 text-indigo-600" />
                <span>Dökkt þema</span>
              </>
            )}
          </button>

          <button
            onClick={() => setConfirmReset((v) => !v)}
            title="Endurstilla framvindu"
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800/90 p-2 text-slate-500 hover:text-rose-500 dark:text-slate-400 dark:hover:text-rose-400 transition"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        aria-hidden={collapsed}
        className={`hidden lg:block lg:shrink-0 lg:h-screen lg:sticky lg:top-0 overflow-hidden transition-[width,opacity] duration-250 ease-in-out ${
          collapsed ? 'lg:w-0 opacity-0 pointer-events-none' : 'lg:w-80 opacity-100'
        }`}
      >
        <div className="w-80 h-full">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 w-80 max-w-[85vw] h-full">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
};

export default Sidebar;
