import React, { useState } from 'react';
import {
  GraduationCap,
  Layers,
  ArrowRight,
  CheckCircle2,
  RotateCcw,
  BookOpen,
  ShieldCheck,
  Target,
  Award,
  AlertTriangle,
  PenTool,
  ArrowLeftRight,
} from 'lucide-react';
import { NavViewId, ProgressState } from '../hooks/useProgress';
import { computeTotalProgress } from './Sidebar';
import { MODULES_META, MODULE_GROUPS } from '../data/modulesMeta';
import { WORKSHOPS, countSolvedCoreProblems } from '../data/workshops';

export interface OverviewDashboardProps {
  progress: ProgressState;
  onSelectModule: (id: NavViewId) => void;
  onStartMockExam: () => void;
  onOpenTheorems: () => void;
  onResetProgress: () => void;
}

export const OverviewDashboard: React.FC<OverviewDashboardProps> = ({
  progress,
  onSelectModule,
  onStartMockExam,
  onOpenTheorems,
  onResetProgress,
}) => {
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const stats = computeTotalProgress(progress);


  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Hero Banner & Exam Simulation CTA */}
      <section className="relative overflow-hidden rounded-3xl border border-indigo-500/30 bg-gradient-to-br from-indigo-600/15 via-slate-900/[0.03] to-emerald-500/10 dark:from-indigo-500/20 dark:via-slate-900/90 dark:to-emerald-500/10 p-6 sm:p-8 shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-8 space-y-4">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/15 px-3 py-1 text-xs font-bold text-indigo-700 dark:text-indigo-300 border border-indigo-500/30">
              <GraduationCap className="h-4 w-4" />
              <span>STÆ107G Línuleg algebra · Háskóli Íslands</span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Gagnvirkur kennslu- og lokaprófsvefur
            </h1>

            <p className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-slate-300 max-w-2xl">
              Byggðu upp djúpt myndrænt innsæi í 2D og 3D fyrir allt námsefni námskeiðsins, æfðu handvirka prófsannreyningu og taktu lokaprófshermingu úr raunverulegum prófdæmum.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                onClick={onStartMockExam}
                className="inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-5 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-500 transition"
              >
                <span>Taka 15 spurninga lokaprófshermingu →</span>
              </button>

              <button
                onClick={onOpenTheorems}
                className="inline-flex items-center gap-2 rounded-2xl border border-slate-300 dark:border-slate-700 bg-white/90 dark:bg-slate-900/90 px-4 py-3.5 text-sm font-bold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                <BookOpen className="h-4 w-4 text-indigo-500" />
                <span>📖 Lykilsetningar (10)</span>
              </button>
            </div>
          </div>

          {/* Readiness Gauge Card */}
          <div className="lg:col-span-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-slate-950/80 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Prófundirbúningur
              </span>
              <span className="font-mono text-2xl font-extrabold text-indigo-600 dark:text-indigo-400">
                {stats.pct}%
              </span>
            </div>

            <div className="h-3 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-500 transition-all duration-500"
                style={{ width: `${stats.pct}%` }}
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-xl bg-slate-50 dark:bg-slate-900 p-2.5 border border-slate-200/70 dark:border-slate-800">
                <div className="flex items-center gap-1 text-slate-500 dark:text-slate-400">
                  <Target className="h-3.5 w-3.5 text-emerald-500" />
                  <span>Ör-áskoranir</span>
                </div>
                <div className="mt-1 font-mono font-bold text-slate-900 dark:text-white">
                  {stats.challengesDone} / {stats.challengesMax}
                </div>
              </div>

              <div className="rounded-xl bg-slate-50 dark:bg-slate-900 p-2.5 border border-slate-200/70 dark:border-slate-800">
                <div className="flex items-center gap-1 text-slate-500 dark:text-slate-400">
                  <Award className="h-3.5 w-3.5 text-indigo-500" />
                  <span>Skilningspróf</span>
                </div>
                <div className="mt-1 font-mono font-bold text-slate-900 dark:text-white">
                  {stats.moduleQuizzesDone} / {stats.moduleQuizzesMax}
                </div>
              </div>

              <div className="rounded-xl bg-slate-50 dark:bg-slate-900 p-2.5 border border-slate-200/70 dark:border-slate-800">
                <div className="flex items-center gap-1 text-slate-500 dark:text-slate-400">
                  <ShieldCheck className="h-3.5 w-3.5 text-amber-500" />
                  <span>Villuleit (M6)</span>
                </div>
                <div className="mt-1 font-mono font-bold text-slate-900 dark:text-white">
                  {stats.verifyDone} / {stats.verifyMax}
                </div>
              </div>

              <div className="rounded-xl bg-slate-50 dark:bg-slate-900 p-2.5 border border-slate-200/70 dark:border-slate-800">
                <div className="flex items-center gap-1 text-slate-500 dark:text-slate-400">
                  <GraduationCap className="h-3.5 w-3.5 text-purple-500" />
                  <span>Prófbanki (M6)</span>
                </div>
                <div className="mt-1 font-mono font-bold text-slate-900 dark:text-white">
                  {stats.finalBankDone} / {stats.finalBankMax}
                </div>
              </div>
            </div>

            {progress.bestMockExam && (
              <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-3 py-2 text-xs font-bold text-emerald-700 dark:text-emerald-300 text-center">
                Besta 15-spurninga lokapróf: {progress.bestMockExam.correct} /{' '}
                {progress.bestMockExam.total}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Modules in STÆ107G curriculum order, grouped */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
            Námsefni STÆ107G í réttri röð
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Farðu í gegnum módúlana í röð — hver byggir á þeim fyrri
          </span>
        </div>

        {MODULE_GROUPS.map((group) => (
        <div key={group.id} className="space-y-3">
          <div
            className={`flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider ${
              group.id === 'finalPrep'
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-indigo-600 dark:text-indigo-400'
            }`}
          >
            {group.id === 'finalPrep' ? (
              <GraduationCap className="h-4 w-4" />
            ) : (
              <Layers className="h-4 w-4" />
            )}
            <span>{group.label}</span>
          </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {MODULES_META.filter((m) => m.group === group.id).map((mod) => {
            const isCapstone = mod.id === 'mod6';
            const doneCh = mod.challengeIds.filter(
              (cid) => progress.completedChallenges[cid]
            ).length;
            const qScore = progress.quizScores[mod.id];

            const modEarned = isCapstone
              ? progress.verificationDeck.correct + progress.finalExamPractice.correct
              : doneCh + (qScore?.correct ?? 0);
            const modMax = isCapstone
              ? 26
              : mod.challengeIds.length + mod.quizTotal;
            const modPct = modMax > 0 ? Math.round((modEarned / modMax) * 100) : 0;
            const isDone = modMax > 0 && modEarned === modMax;

            return (
              <button
                key={mod.id}
                onClick={() => onSelectModule(mod.id)}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5 text-left hover:border-indigo-500/60 hover:shadow-md transition"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-xs font-bold text-white">
                        {mod.number}
                      </span>
                      <span className="inline-flex items-center rounded-md bg-slate-500/10 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:text-slate-300 border border-slate-400/30">
                        {mod.chapter}
                      </span>
                      {isCapstone && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                          Lokaprófsbanki
                        </span>
                      )}
                    </div>

                    {isDone && (
                      <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                    )}
                  </div>

                  <div>
                    <h3 className="text-base font-extrabold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition">
                      {mod.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                      {mod.subtitle}
                    </p>
                  </div>
                </div>

                <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800/80 space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                    <span>
                      {isCapstone
                        ? `Villuleit: ${progress.verificationDeck.correct}/6 · Prófbanki: ${progress.finalExamPractice.correct}/20`
                        : `Áskoranir: ${doneCh}/${mod.challengeIds.length} · Próf: ${
                            qScore?.correct ?? 0
                          }/${mod.quizTotal}`}
                    </span>
                    <span className="font-mono font-bold">{modPct}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-indigo-500 transition-all duration-500"
                      style={{ width: `${modPct}%` }}
                    />
                  </div>
                  <div className="pt-1 inline-flex items-center gap-1 text-xs font-bold text-indigo-600 dark:text-indigo-400">
                    <span>Opna módúl {mod.number}</span>
                    <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
        </div>
        ))}
      </section>

      {/* Vinnustofur — Socratic Walkthroughs */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
            <PenTool className="h-4 w-4" />
            <span>Vinnustofur — Sókratísk dæmaleiðsögn</span>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Reiknaðu á blaði fyrst með 3-þrepa vísbendingum & sjálfstékki
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {WORKSHOPS.map((ws) => {
            const { done, total } = countSolvedCoreProblems(
              ws,
              progress.completedWorkshopSubparts
            );
            const pct = total > 0 ? Math.round((done / total) * 100) : 0;
            const isDone = done === total;

            return (
              <button
                key={ws.id}
                onClick={() => onSelectModule(ws.id)}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5 text-left hover:border-amber-500/60 hover:shadow-md transition"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex h-7 px-2 items-center justify-center rounded-lg bg-amber-500/15 text-xs font-bold text-amber-700 dark:text-amber-300 border border-amber-500/30">
                        V{ws.number}
                      </span>
                      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        Einkakennari á blaði
                      </span>
                    </div>
                    {isDone && (
                      <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                    )}
                  </div>

                  <div>
                    <h3 className="text-base font-extrabold text-slate-900 dark:text-white group-hover:text-amber-600 dark:group-hover:text-amber-400 transition">
                      {ws.title}: {ws.subtitle}
                    </h3>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                    <span>
                      Leyst dæmi: {done} / {total}
                    </span>
                    <span className="font-mono font-bold">{pct}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-amber-500 transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="pt-1 inline-flex items-center gap-1 text-xs font-bold text-amber-600 dark:text-amber-400">
                    <span>Opna {ws.title}</span>
                    <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Aukaefni — Deep Dive Studio */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-violet-600 dark:text-violet-400">
            <ArrowLeftRight className="h-4 w-4" />
            <span>Aukaefni (Djúpköfun)</span>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Örvamyndir, 2D/3D þjöppun, vendistök &amp; 6 prófspurningar
          </span>
        </div>

        {(() => {
          const drillCorrect = progress.injSurjDrill?.correct ?? 0;
          const pct = Math.round((drillCorrect / 6) * 100);
          return (
            <button
              onClick={() => onSelectModule('extra_injsurj')}
              className="group w-full flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5 text-left hover:border-violet-500/60 hover:shadow-md transition"
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-7 px-2.5 items-center justify-center rounded-lg bg-violet-500/15 text-xs font-bold text-violet-700 dark:text-violet-300 border border-violet-500/30">
                    Djúpköfun
                  </span>
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Fyrirlestrar 5, 7, 12 &amp; Vinnustofa 4
                  </span>
                </div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white group-hover:text-violet-600 dark:group-hover:text-violet-400 transition">
                  Eintæk, Átæk &amp; Gagntæk föll
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Myndræn kennsla, vendistök &amp; æfingar
                </p>
              </div>

              <div className="sm:w-56 shrink-0 space-y-2">
                <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                  <span>Hraðþjálfun: {drillCorrect} / 6</span>
                  <span className="font-mono font-bold">{pct}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-violet-500 transition-all duration-500"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="inline-flex items-center gap-1 text-xs font-bold text-violet-600 dark:text-violet-400">
                  <span>Opna djúpköfun</span>
                  <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </div>
            </button>
          );
        })()}
      </section>

      {/* Reset Progress Footer Card with Confirmation Dialog */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Framvindugeymsla í vafra (localStorage)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Öll framvinda þín í ör-áskorunum, villuleit og skilningsprófum vistast sjálfkrafa í þessum vafra.
          </p>
        </div>

        {!confirmResetOpen ? (
          <button
            onClick={() => setConfirmResetOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-xs font-bold text-rose-700 dark:text-rose-300 hover:bg-rose-500/20 transition"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Endurstilla framvindu</span>
          </button>
        ) : (
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-rose-500/50 bg-rose-500/10 px-3.5 py-2">
            <AlertTriangle className="h-4 w-4 text-rose-500" />
            <span className="text-xs font-bold text-rose-800 dark:text-rose-200">
              Eyða allri framvindu?
            </span>
            <button
              onClick={() => {
                onResetProgress();
                setConfirmResetOpen(false);
              }}
              className="rounded-lg bg-rose-600 px-3 py-1 text-xs font-bold text-white hover:bg-rose-500 transition"
            >
              Já, endurstilla
            </button>
            <button
              onClick={() => setConfirmResetOpen(false)}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              Hætta við
            </button>
          </div>
        )}
      </section>
    </div>
  );
};

export default OverviewDashboard;
