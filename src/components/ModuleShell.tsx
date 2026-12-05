import React, { useState, useEffect, useMemo } from 'react';
import {
  Lightbulb,
  Sliders,
  GraduationCap,
  HelpCircle,
  Check,
  X,
  RotateCcw,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Link2,
} from 'lucide-react';
import { MathTex, MathText } from './MathTex';
import { MicroChallenge } from './ChallengeHUD';
import { ModuleId, QuizScore } from '../hooks/useProgress';
import { getModuleMeta, getNextModule } from '../data/modulesMeta';
import { useModuleNav } from './ModuleNavContext';
import { WorkedExamExamples } from './WorkedExamExamples';
import { getExamExamples } from '../data/examExamples';

export type { MicroChallenge };

export interface QuizQuestion {
  id: string;
  type: 'mcq' | 'tf';
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  theoremRef: string;
}

export interface ExamBridgeData {
  theoremTitle: string;
  theoremStatement: string;
  verificationTitle: string;
  verificationSteps: string[];
  verificationFormulaTex: string;
  examTip: string;
}

export interface ModuleShellProps {
  moduleId: ModuleId;
  moduleNumber: number;
  /** Optional override; defaults to the curriculum title in MODULES_META */
  title?: string;
  /** Multi-line module description, shown inside Step 1 */
  subtitle: string;
  /** "Tengsl við fyrri kafla" callout shown at the top of Step 1 */
  connectionText?: string;
  coreIdeaText: string;
  coreFormulaTex: string;
  coreFormulaCaption?: string;
  challenges: MicroChallenge[];
  examBridge: ExamBridgeData;
  questions: QuizQuestion[];
  quizScore?: QuizScore;
  onAnswerQuestion: (
    moduleId: ModuleId,
    questionId: string,
    selectedIdx: number,
    correctIdx: number,
    totalQuestions: number,
    allQuestions: Array<{ id: string; correctIndex: number }>
  ) => void;
  onResetQuiz: (moduleId: ModuleId) => void;
  children: React.ReactNode;
}

type StepKey = 'idea' | 'sim' | 'bridge' | 'quiz';

export const ModuleShell: React.FC<ModuleShellProps> = ({
  moduleId,
  moduleNumber,
  title: titleOverride,
  subtitle,
  connectionText,
  coreIdeaText,
  coreFormulaTex,
  coreFormulaCaption,
  challenges,
  examBridge,
  questions,
  quizScore,
  onAnswerQuestion,
  onResetQuiz,
  children,
}) => {
  const meta = getModuleMeta(moduleId);
  const title = titleOverride ?? meta?.title ?? '';
  const nextModule = getNextModule(moduleId);
  const examExamples = useMemo(() => getExamExamples(moduleId), [moduleId]);
  const { goToView } = useModuleNav();

  // Guided flow: every module opens on Step 1 (Kjarnahugmynd)
  const [activeStep, setActiveStep] = useState<StepKey>('idea');

  useEffect(() => {
    setActiveStep('idea');
  }, [moduleId]);

  const goToStep = (step: StepKey) => {
    setActiveStep(step);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const completedChallengeCount = challenges.filter((c) => c.completed).length;
  const allChallengesDone =
    challenges.length > 0 && completedChallengeCount === challenges.length;

  const quizCorrect = quizScore?.correct ?? 0;
  const allQuizDone = questions.length > 0 && quizCorrect === questions.length;
  const answers = quizScore?.answers ?? {};

  const steps: Array<{
    key: StepKey;
    label: string;
    icon: React.FC<{ className?: string }>;
    badge?: string;
    done?: boolean;
  }> = [
    {
      key: 'idea',
      label: '1. Kjarnahugmynd',
      icon: Lightbulb,
    },
    {
      key: 'sim',
      label: '2. Gagnvirkur hermir',
      icon: Sliders,
      badge: `${completedChallengeCount}/${challenges.length}`,
      done: allChallengesDone,
    },
    {
      key: 'bridge',
      label: '3. Prófbrú',
      icon: GraduationCap,
    },
    {
      key: 'quiz',
      label: '4. Skilningspróf',
      icon: HelpCircle,
      badge: `${quizCorrect}/${questions.length}`,
      done: allQuizDone,
    },
  ];

  const isCockpit = activeStep === 'sim';

  return (
    <div
      className={`mx-auto px-4 sm:px-6 py-4 space-y-4 ${
        isCockpit ? 'w-full max-w-[1680px]' : 'max-w-5xl'
      }`}
    >
      {/* Header: Row 1 = badge + full-width title, Row 2 = full-width stepper */}
      <header className="space-y-3 pb-3 border-b border-slate-200 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 min-w-0">
          <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-indigo-500/15 px-2 py-0.5 text-[11px] font-bold text-indigo-600 dark:text-indigo-300 border border-indigo-500/30">
            Módúll {moduleNumber}
            {meta?.chapter && (
              <span className="font-semibold text-indigo-500/80 dark:text-indigo-300/80">
                · {meta.chapter}
              </span>
            )}
          </span>
          <h1 className="min-w-0 text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {title}
          </h1>
        </div>

        {/* 4-Step Segmented Stepper (full width) */}
        <nav
          aria-label="Kennsluskref módúls"
          className="grid w-full grid-cols-2 sm:grid-cols-4 gap-1 rounded-xl bg-slate-200/80 dark:bg-slate-900 border border-slate-300/70 dark:border-slate-800 p-1"
        >
          {steps.map((st) => {
            const Icon = st.icon;
            const active = activeStep === st.key;
            return (
              <button
                key={st.key}
                onClick={() => setActiveStep(st.key)}
                aria-current={active ? 'step' : undefined}
                className={`inline-flex min-w-0 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs sm:text-[13px] font-bold transition ${
                  active
                    ? 'bg-white dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {st.done ? (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                ) : (
                  <Icon
                    className={`h-3.5 w-3.5 shrink-0 ${
                      active ? 'text-indigo-500' : 'opacity-70'
                    }`}
                  />
                )}
                <span className="truncate">{st.label}</span>
                {st.badge && (
                  <span
                    className={`shrink-0 inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-mono font-bold leading-none ${
                      st.done
                        ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                        : 'bg-slate-200 dark:bg-slate-700/80 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {st.done && '✓ '}
                    {st.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </header>

      {/* STEP 1: Kjarnahugmyndin */}
      {activeStep === 'idea' && (
        <section className="max-w-4xl mx-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/85 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex items-center gap-2 text-xs font-bold text-indigo-600 dark:text-indigo-400">
            <Lightbulb className="h-4 w-4" />
            <span>Þrep 1 · Kjarnahugmyndin (30 sek)</span>
          </div>

          {connectionText && (
            <div className="rounded-xl border border-sky-500/30 bg-sky-500/[0.07] px-4 py-3.5 space-y-1.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-sky-700 dark:text-sky-300">
                <Link2 className="h-3.5 w-3.5" />
                <span>Tengsl við fyrri kafla — af hverju skiptir þetta máli?</span>
              </div>
              <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                <MathText text={connectionText} />
              </p>
            </div>
          )}

          <p className="text-sm sm:text-[15px] leading-relaxed text-slate-600 dark:text-slate-300">
            <MathText text={subtitle} />
          </p>

          <p className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-slate-200">
            <MathText text={coreIdeaText} />
          </p>

          <div className="rounded-xl bg-slate-50 dark:bg-slate-950/90 border border-slate-200/80 dark:border-slate-800 px-5 py-5 text-center">
            <MathTex tex={coreFormulaTex} block />
            {coreFormulaCaption && (
              <p className="mt-2 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                <MathText text={coreFormulaCaption} />
              </p>
            )}
          </div>

        </section>
      )}

      {/* STEP 2: Single-Viewport Cockpit Simulator */}
      {activeStep === 'sim' && (
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-3.5 sm:p-4 shadow-sm">
          {children}
        </section>
      )}

      {/* STEP 3: Brú yfir á lokaprófið */}
      {activeStep === 'bridge' && (
        <section className="max-w-4xl mx-auto rounded-2xl border border-amber-500/35 bg-amber-500/[0.06] dark:bg-amber-500/[0.07] p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex items-center gap-2.5">
            <GraduationCap className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            <div>
              <span className="block text-xs font-bold text-amber-600 dark:text-amber-400">
                Þrep 3 · Brú yfir á lokaprófið
              </span>
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                Setningatilvísun og handvirk sannreyning á prófi
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="rounded-xl bg-white/90 dark:bg-slate-950/80 border border-amber-500/25 p-5 space-y-3">
              <h3 className="text-xs font-bold text-amber-600 dark:text-amber-400">
                Setning sem á að nefna í rökstuðningi
              </h3>
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                <MathText text={examBridge.theoremTitle} />
              </p>
              <p className="text-xs sm:text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                <MathText text={examBridge.theoremStatement} />
              </p>
              <div className="pt-2.5 border-t border-slate-200 dark:border-slate-800 text-xs text-amber-800 dark:text-amber-300">
                <strong>Prófaráð:</strong> <MathText text={examBridge.examTip} />
              </div>
            </div>

            <div className="rounded-xl bg-white/90 dark:bg-slate-950/80 border border-amber-500/25 p-5 space-y-3">
              <h3 className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                {examBridge.verificationTitle}
              </h3>
              <ul className="space-y-2 text-xs sm:text-sm text-slate-700 dark:text-slate-300 list-disc pl-4">
                {examBridge.verificationSteps.map((step, i) => (
                  <li key={i}>
                    <MathText text={step} />
                  </li>
                ))}
              </ul>
              <div className="rounded-lg bg-slate-100 dark:bg-slate-900 px-3 py-2.5 text-center border border-slate-200 dark:border-slate-800">
                <MathTex tex={examBridge.verificationFormulaTex} block />
              </div>
            </div>
          </div>

          {examExamples.length > 0 && <WorkedExamExamples examples={examExamples} />}
        </section>
      )}

      {/* STEP 4: Skilningspróf */}
      {activeStep === 'quiz' && (
        <section className="max-w-4xl mx-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/85 p-5 sm:p-7 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-indigo-600 dark:text-indigo-400">
                <HelpCircle className="h-4 w-4" />
                <span>Þrep 4 · Skilningspróf úr módúl {moduleNumber}</span>
              </div>
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white mt-0.5">
                Prófaðu innsæið og rökstuðninginn
              </h2>
            </div>

            <div className="flex items-center gap-3">
              <span
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold border ${
                  allQuizDone
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                    : 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border-indigo-500/30'
                }`}
              >
                {allQuizDone && <CheckCircle2 className="h-3.5 w-3.5" />}
                Einkunn: {quizCorrect} / {questions.length}
              </span>
              {Object.keys(answers).length > 0 && (
                <button
                  onClick={() => onResetQuiz(moduleId)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reyna aftur
                </button>
              )}
            </div>
          </div>

          <div className="space-y-4">
            {questions.map((q, qIdx) => {
              const selected = answers[q.id];
              const isAnswered = selected !== undefined;
              const isCorrect = selected === q.correctIndex;

              return (
                <div
                  key={q.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4 sm:p-5 space-y-3.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100">
                      <span className="mr-2 font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400">
                        Spurning {qIdx + 1}
                      </span>
                      <MathText text={q.question} />
                    </div>
                    <span className="shrink-0 rounded bg-slate-200 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:text-slate-400">
                      {q.type === 'tf' ? 'Satt / Ósatt' : 'Fjölval'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {q.options.map((opt, oIdx) => {
                      const isThisSelected = selected === oIdx;
                      const isThisCorrect = oIdx === q.correctIndex;

                      let btnStyle =
                        'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-indigo-400 dark:hover:border-indigo-500/60 text-slate-700 dark:text-slate-200';
                      if (isAnswered) {
                        if (isThisCorrect) {
                          btnStyle =
                            'border-emerald-500/70 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200 font-medium';
                        } else if (isThisSelected && !isThisCorrect) {
                          btnStyle =
                            'border-rose-500/70 bg-rose-500/10 text-rose-800 dark:text-rose-200';
                        } else {
                          btnStyle =
                            'border-slate-200/60 dark:border-slate-800/60 bg-white/50 dark:bg-slate-900/40 text-slate-400 dark:text-slate-500';
                        }
                      }

                      return (
                        <button
                          key={oIdx}
                          onClick={() =>
                            onAnswerQuestion(
                              moduleId,
                              q.id,
                              oIdx,
                              q.correctIndex,
                              questions.length,
                              questions
                            )
                          }
                          className={`flex items-center justify-between gap-2 rounded-lg border px-3.5 py-2.5 text-left text-xs sm:text-sm transition ${btnStyle}`}
                        >
                          <span>
                            <MathText text={opt} />
                          </span>
                          {isAnswered && isThisCorrect && (
                            <Check className="h-4 w-4 shrink-0 text-emerald-500" />
                          )}
                          {isAnswered && isThisSelected && !isThisCorrect && (
                            <X className="h-4 w-4 shrink-0 text-rose-500" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {isAnswered && (
                    <div
                      className={`rounded-lg p-3.5 text-xs sm:text-sm leading-relaxed border ${
                        isCorrect
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-slate-800 dark:text-slate-200'
                          : 'bg-amber-500/10 border-amber-500/30 text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      <p className="font-bold mb-1">
                        {isCorrect
                          ? 'Rétt svar!'
                          : 'Ekki alveg — skoðum rökstuðninginn:'}
                      </p>
                      <p>
                        <MathText text={q.explanation} />
                      </p>
                      <p className="mt-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-300">
                        Tilvísun: <MathText text={q.theoremRef} />
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      <StepNavBar
        activeStep={activeStep}
        steps={steps}
        onGoToStep={goToStep}
        nextModuleLabel={nextModule ? `Módúll ${nextModule.number}` : undefined}
        onNextModule={nextModule ? () => goToView(nextModule.id) : undefined}
      />
    </div>
  );
};

const STEP_ORDER: StepKey[] = ['idea', 'sim', 'bridge', 'quiz'];

/** Bottom "← Fyrra skref / Næsta skref →" navigation shown under every step. */
const StepNavBar: React.FC<{
  activeStep: StepKey;
  steps: Array<{ key: StepKey; label: string }>;
  onGoToStep: (step: StepKey) => void;
  nextModuleLabel?: string;
  onNextModule?: () => void;
}> = ({ activeStep, steps, onGoToStep, nextModuleLabel, onNextModule }) => {
  const idx = STEP_ORDER.indexOf(activeStep);
  const prevStep = idx > 0 ? STEP_ORDER[idx - 1] : undefined;
  const nextStep = idx < STEP_ORDER.length - 1 ? STEP_ORDER[idx + 1] : undefined;
  const nextLabel = nextStep ? steps.find((s) => s.key === nextStep)?.label : undefined;
  const isCockpit = activeStep === 'sim';

  return (
    <nav
      aria-label="Skrefaleiðsögn"
      className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/70 px-4 py-3 ${
        isCockpit ? '' : 'max-w-4xl mx-auto'
      }`}
    >
      <div>
        {prevStep && (
          <button
            onClick={() => onGoToStep(prevStep)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Fyrra skref</span>
          </button>
        )}
      </div>

      {nextStep && nextLabel ? (
        <button
          onClick={() => onGoToStep(nextStep)}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 sm:px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm hover:bg-indigo-500 transition"
        >
          <span>Næsta skref: {nextLabel}</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      ) : onNextModule ? (
        <button
          onClick={onNextModule}
          title={nextModuleLabel}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 sm:px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm hover:bg-emerald-500 transition"
        >
          <span>Áfram í næsta módúl</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      ) : null}
    </nav>
  );
};

export default ModuleShell;
