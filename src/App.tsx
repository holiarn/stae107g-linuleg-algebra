import React, { useState, useMemo } from 'react';
import { Menu, LayoutDashboard, GraduationCap } from 'lucide-react';
import { useProgress, NavViewId } from './hooks/useProgress';
import { Sidebar, MODULES_META } from './components/Sidebar';
import { TheoremDrawer } from './components/TheoremDrawer';
import { ModuleNavContext } from './components/ModuleNavContext';
import { OverviewDashboard } from './components/OverviewDashboard';
import { Module1Span } from './modules/Module1Span';
import { Module2Transformations } from './modules/Module2Transformations';
import { Module3SubspacesCoords } from './modules/Module3SubspacesCoords';
import { Module4Eigen } from './modules/Module4Eigen';
import { Module5Ortho } from './modules/Module5Ortho';
import { Module6ExamMastery } from './modules/Module6ExamMastery';
import { WorkshopView } from './components/WorkshopView';
import { getWorkshopById } from './data/workshops';

export const App: React.FC = () => {
  const {
    state,
    toggleTheme,
    setActiveModule,
    markChallengeComplete,
    recordQuizAnswer,
    resetModuleQuiz,
    recordVerificationVerdict,
    resetVerificationDeck,
    recordFinalPracticeAnswer,
    resetFinalPractice,
    recordMockExamResult,
    markWorkshopSubpartComplete,
    resetWorkshopProgress,
    resetAllProgress,
  } = useProgress();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [theoremDrawerOpen, setTheoremDrawerOpen] = useState(false);
  const [launchMockSignal, setLaunchMockSignal] = useState(0);

  const isDark = state.theme === 'dark';

  const handleSelectView = (viewId: NavViewId) => {
    setActiveModule(viewId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // handleSelectView only depends on the stable setActiveModule callback
  const moduleNav = useMemo(
    () => ({
      goToView: (viewId: NavViewId) => {
        setActiveModule(viewId);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      },
    }),
    [setActiveModule]
  );

  const handleLaunchMockExam = () => {
    setLaunchMockSignal((n) => n + 1);
    setActiveModule('mod6');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const currentModuleMeta = MODULES_META.find(
    (m) => m.id === state.activeModule
  );
  const currentWorkshop =
    state.activeModule === 'ws11' || state.activeModule === 'ws12'
      ? getWorkshopById(state.activeModule)
      : undefined;

  const renderActiveView = () => {
    if (currentWorkshop) {
      return (
        <WorkshopView
          workshop={currentWorkshop}
          dark={isDark}
          completedSubparts={state.completedWorkshopSubparts}
          onCompleteSubpart={markWorkshopSubpartComplete}
          onResetWorkshop={resetWorkshopProgress}
        />
      );
    }

    switch (state.activeModule) {
      case 'overview':
        return (
          <OverviewDashboard
            progress={state}
            onSelectModule={handleSelectView}
            onStartMockExam={handleLaunchMockExam}
            onOpenTheorems={() => setTheoremDrawerOpen(true)}
            onResetProgress={resetAllProgress}
          />
        );
      case 'mod1':
        return (
          <Module1Span
            dark={isDark}
            completedChallenges={state.completedChallenges}
            quizScore={state.quizScores.mod1}
            onCompleteChallenge={markChallengeComplete}
            onAnswerQuestion={recordQuizAnswer}
            onResetQuiz={resetModuleQuiz}
          />
        );
      case 'mod2':
        return (
          <Module2Transformations
            dark={isDark}
            completedChallenges={state.completedChallenges}
            quizScore={state.quizScores.mod2}
            onCompleteChallenge={markChallengeComplete}
            onAnswerQuestion={recordQuizAnswer}
            onResetQuiz={resetModuleQuiz}
          />
        );
      case 'mod3':
        return (
          <Module3SubspacesCoords
            dark={isDark}
            completedChallenges={state.completedChallenges}
            quizScore={state.quizScores.mod3}
            onCompleteChallenge={markChallengeComplete}
            onAnswerQuestion={recordQuizAnswer}
            onResetQuiz={resetModuleQuiz}
          />
        );
      case 'mod4':
        return (
          <Module4Eigen
            dark={isDark}
            completedChallenges={state.completedChallenges}
            quizScore={state.quizScores.mod4}
            onCompleteChallenge={markChallengeComplete}
            onAnswerQuestion={recordQuizAnswer}
            onResetQuiz={resetModuleQuiz}
          />
        );
      case 'mod5':
        return (
          <Module5Ortho
            dark={isDark}
            completedChallenges={state.completedChallenges}
            quizScore={state.quizScores.mod5}
            onCompleteChallenge={markChallengeComplete}
            onAnswerQuestion={recordQuizAnswer}
            onResetQuiz={resetModuleQuiz}
          />
        );
      case 'mod6':
        return (
          <Module6ExamMastery
            initialTab={launchMockSignal > 0 ? 'exam' : 'imt'}
            initialExamMode={launchMockSignal > 0 ? 'mock' : 'practice'}
            launchMockSignal={launchMockSignal}
            verificationDeck={state.verificationDeck}
            onRecordVerification={recordVerificationVerdict}
            onResetVerification={resetVerificationDeck}
            finalExamPractice={state.finalExamPractice}
            onRecordFinalPractice={recordFinalPracticeAnswer}
            onResetFinalPractice={resetFinalPractice}
            bestMockExam={state.bestMockExam}
            onRecordMockExam={recordMockExamResult}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <Sidebar
        progress={state}
        onSelectView={handleSelectView}
        onToggleTheme={toggleTheme}
        onResetProgress={resetAllProgress}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Global Sticky Top Header Bar (Accessible from every view) */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 px-4 sm:px-6 lg:px-8 py-3 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden rounded-lg border border-slate-300 dark:border-slate-700 p-1.5 text-slate-700 dark:text-slate-200"
              aria-label="Opna valmynd"
            >
              <Menu className="h-5 w-5" />
            </button>

            {state.activeModule !== 'overview' && (
              <button
                onClick={() => handleSelectView('overview')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-slate-800/80 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:border-indigo-400 transition shrink-0"
              >
                <LayoutDashboard className="h-3.5 w-3.5 text-indigo-500" />
                <span className="hidden sm:inline">Yfirlit</span>
              </button>
            )}

            <span className="truncate text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200">
              {currentModuleMeta
                ? `Módúll ${currentModuleMeta.number}: ${currentModuleMeta.title}`
                : currentWorkshop
                ? `${currentWorkshop.title}: ${currentWorkshop.subtitle}`
                : 'STÆ107G · Yfirlit & Prófundirbúningur'}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleLaunchMockExam}
              className="hidden md:inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3 py-1.5 text-xs font-bold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-500/20 transition"
            >
              <GraduationCap className="h-4 w-4" />
              <span>Lokaprófshermir</span>
            </button>

            <button
              onClick={() => setTheoremDrawerOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs sm:text-sm font-bold text-white shadow-xs hover:bg-indigo-500 transition"
            >
              <span>📖 Lykilsetningar</span>
            </button>
          </div>
        </header>

        <main className="flex-1">
          <ModuleNavContext.Provider value={moduleNav}>
            {renderActiveView()}
          </ModuleNavContext.Provider>
        </main>
      </div>

      <TheoremDrawer
        open={theoremDrawerOpen}
        onClose={() => setTheoremDrawerOpen(false)}
      />
    </div>
  );
};

export default App;
