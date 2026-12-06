import { useState, useEffect, useCallback } from 'react';

export type ModuleId = 'mod1' | 'mod2' | 'mod3' | 'mod4' | 'mod5' | 'mod6';
export type WorkshopId = 'ws9' | 'ws10' | 'ws11' | 'ws12';
export type ExtraId = 'extra_injsurj';
export type NavViewId = 'overview' | ModuleId | WorkshopId | ExtraId;

export interface QuizScore {
  correct: number;
  total: number;
  answers: Record<string, number>;
}

export interface VerificationDeckProgress {
  answers: Record<string, 'valid' | 'invalid'>;
  correct: number;
}

export interface FinalExamPracticeProgress {
  answers: Record<string, number>;
  correct: number;
}

export interface ProgressState {
  theme: 'dark' | 'light';
  sidebarCollapsed: boolean;
  activeModule: NavViewId;
  completedChallenges: Record<string, boolean>;
  completedWorkshopSubparts: Record<string, boolean>;
  quizScores: Partial<Record<ModuleId, QuizScore>>;
  verificationDeck: VerificationDeckProgress;
  finalExamPractice: FinalExamPracticeProgress;
  injSurjDrill: QuizScore;
  bestMockExam?: { correct: number; total: number };
}

const STORAGE_KEY = 'stae107g_progress_v1';

const DEFAULT_STATE: ProgressState = {
  theme: 'dark',
  sidebarCollapsed: false,
  activeModule: 'overview',
  completedChallenges: {},
  completedWorkshopSubparts: {},
  quizScores: {},
  verificationDeck: { answers: {}, correct: 0 },
  finalExamPractice: { answers: {}, correct: 0 },
  injSurjDrill: { correct: 0, total: 6, answers: {} },
};

function loadInitialState(): ProgressState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<ProgressState>;
    return {
      theme: parsed.theme === 'light' ? 'light' : 'dark',
      sidebarCollapsed: Boolean(parsed.sidebarCollapsed),
      activeModule: parsed.activeModule ?? 'overview',
      completedChallenges: parsed.completedChallenges ?? {},
      completedWorkshopSubparts: parsed.completedWorkshopSubparts ?? {},
      quizScores: parsed.quizScores ?? {},
      verificationDeck: parsed.verificationDeck ?? { answers: {}, correct: 0 },
      finalExamPractice: parsed.finalExamPractice ?? { answers: {}, correct: 0 },
      injSurjDrill: parsed.injSurjDrill ?? { correct: 0, total: 6, answers: {} },
      bestMockExam: parsed.bestMockExam,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function useProgress() {
  const [state, setState] = useState<ProgressState>(loadInitialState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    if (state.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.theme]);

  const toggleTheme = useCallback(() => {
    setState((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  }, []);

  const toggleSidebarCollapsed = useCallback(() => {
    setState((prev) => ({
      ...prev,
      sidebarCollapsed: !prev.sidebarCollapsed,
    }));
  }, []);

  const setActiveModule = useCallback((viewId: NavViewId) => {
    setState((prev) => ({
      ...prev,
      activeModule: viewId,
    }));
  }, []);

  const markChallengeComplete = useCallback((challengeId: string) => {
    setState((prev) => {
      if (prev.completedChallenges[challengeId]) return prev;
      return {
        ...prev,
        completedChallenges: {
          ...prev.completedChallenges,
          [challengeId]: true,
        },
      };
    });
  }, []);

  const recordQuizAnswer = useCallback(
    (
      moduleId: ModuleId,
      questionId: string,
      selectedIdx: number,
      correctIdx: number,
      totalQuestions: number,
      allQuestions: Array<{ id: string; correctIndex: number }>
    ) => {
      setState((prev) => {
        const existing = prev.quizScores[moduleId] ?? {
          correct: 0,
          total: totalQuestions,
          answers: {},
        };
        const updatedAnswers = {
          ...existing.answers,
          [questionId]: selectedIdx,
        };
        let correctCount = 0;
        for (const q of allQuestions) {
          if (updatedAnswers[q.id] === q.correctIndex) {
            correctCount++;
          }
        }
        void correctIdx;
        return {
          ...prev,
          quizScores: {
            ...prev.quizScores,
            [moduleId]: {
              correct: correctCount,
              total: totalQuestions,
              answers: updatedAnswers,
            },
          },
        };
      });
    },
    []
  );

  const resetModuleQuiz = useCallback((moduleId: ModuleId) => {
    setState((prev) => {
      const nextScores = { ...prev.quizScores };
      delete nextScores[moduleId];
      return {
        ...prev,
        quizScores: nextScores,
      };
    });
  }, []);

  const recordVerificationVerdict = useCallback(
    (
      caseId: string,
      verdict: 'valid' | 'invalid',
      allCases: Array<{ id: string; isValid: boolean }>
    ) => {
      setState((prev) => {
        const nextAnswers = {
          ...prev.verificationDeck.answers,
          [caseId]: verdict,
        };
        let correct = 0;
        for (const c of allCases) {
          const ans = nextAnswers[c.id];
          if (
            (ans === 'valid' && c.isValid) ||
            (ans === 'invalid' && !c.isValid)
          ) {
            correct++;
          }
        }
        return {
          ...prev,
          verificationDeck: {
            answers: nextAnswers,
            correct,
          },
        };
      });
    },
    []
  );

  const resetVerificationDeck = useCallback(() => {
    setState((prev) => ({
      ...prev,
      verificationDeck: { answers: {}, correct: 0 },
    }));
  }, []);

  const recordFinalPracticeAnswer = useCallback(
    (
      questionId: string,
      selectedIdx: number,
      allQuestions: Array<{ id: string; correctIndex: number }>
    ) => {
      setState((prev) => {
        const nextAnswers = {
          ...prev.finalExamPractice.answers,
          [questionId]: selectedIdx,
        };
        let correct = 0;
        for (const q of allQuestions) {
          if (nextAnswers[q.id] === q.correctIndex) {
            correct++;
          }
        }
        return {
          ...prev,
          finalExamPractice: {
            answers: nextAnswers,
            correct,
          },
        };
      });
    },
    []
  );

  const resetFinalPractice = useCallback(() => {
    setState((prev) => ({
      ...prev,
      finalExamPractice: { answers: {}, correct: 0 },
    }));
  }, []);

  const recordMockExamResult = useCallback((correct: number, total: number) => {
    setState((prev) => {
      const prevBest = prev.bestMockExam?.correct ?? -1;
      if (correct <= prevBest) return prev;
      return {
        ...prev,
        bestMockExam: { correct, total },
      };
    });
  }, []);

  const markWorkshopSubpartComplete = useCallback((subpartId: string) => {
    setState((prev) => {
      if (prev.completedWorkshopSubparts[subpartId]) return prev;
      return {
        ...prev,
        completedWorkshopSubparts: {
          ...prev.completedWorkshopSubparts,
          [subpartId]: true,
        },
      };
    });
  }, []);

  const resetWorkshopProgress = useCallback((subpartIds: string[]) => {
    setState((prev) => {
      const next = { ...prev.completedWorkshopSubparts };
      for (const id of subpartIds) {
        delete next[id];
      }
      return {
        ...prev,
        completedWorkshopSubparts: next,
      };
    });
  }, []);

  const recordInjSurjDrillAnswer = useCallback(
    (
      questionId: string,
      selectedIdx: number,
      allQuestions: Array<{ id: string; correctIndex: number }>
    ) => {
      setState((prev) => {
        const nextAnswers = {
          ...prev.injSurjDrill.answers,
          [questionId]: selectedIdx,
        };
        let correct = 0;
        for (const q of allQuestions) {
          if (nextAnswers[q.id] === q.correctIndex) {
            correct++;
          }
        }
        return {
          ...prev,
          injSurjDrill: {
            correct,
            total: allQuestions.length,
            answers: nextAnswers,
          },
        };
      });
    },
    []
  );

  const resetInjSurjDrill = useCallback(() => {
    setState((prev) => ({
      ...prev,
      injSurjDrill: { correct: 0, total: 6, answers: {} },
    }));
  }, []);

  const resetAllProgress = useCallback(() => {
    setState((prev) => ({
      ...DEFAULT_STATE,
      theme: prev.theme,
      sidebarCollapsed: prev.sidebarCollapsed,
      activeModule: prev.activeModule,
    }));
  }, []);

  return {
    state,
    toggleTheme,
    toggleSidebarCollapsed,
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
    recordInjSurjDrillAnswer,
    resetInjSurjDrill,
    resetAllProgress,
  };
}
