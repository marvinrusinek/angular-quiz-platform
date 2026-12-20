import { Option, QuestionPayload, QuizQuestion } from '@shared/models';

// Shared result shapes of the Quiz Content Loader (QCL). They live in their own file, with no import of the loader or its helpers, so that the
// loader and its three helper services (qcl-fet-gate, qcl-question-fetch, qcl-session-restore) can all depend on the TYPES without the helpers
// importing the loader back (that type-only edge made the four files an import cycle). quiz-content-loader.service.ts re-exports them, so its
// public API is unchanged.

/**
 * Result from fetchAndSetQuestionData preparation.
 */
export interface FetchQuestionResult {
  success: boolean;
  question: QuizQuestion | null;
  currentQuestion: QuizQuestion | null;
  trimmedText: string;
  clonedOptions: Option[];
  finalOptions: Option[];
  explanationText: string;
  isAnswered: boolean;
  questionPayload: QuestionPayload | null;
  shouldStartTimer: boolean;
}

/**
 * Result from loadQuestionByRouteIndex preparation.
 */
export interface RouteQuestionResult {
  success: boolean;
  question: QuizQuestion | null;
  questionText: string;
  optionsWithIds: Option[];
  questionIndex: number;
  totalCount: number;
}

/**
 * Result from syncQuestionSnapshotFromSession.
 */
export interface SessionSnapshotResult {
  isEmpty: boolean;
  normalizedIndex: number;
  question: QuizQuestion | null;
  trimmedQuestionText: string;
  normalizedOptions: Option[];
  trimmedExplanation: string;
}

/**
 * Result from updateQuestionStateAndExplanation.
 */
export interface QuestionStateResult {
  handled: boolean;
  explanationText: string;
  showExplanation: boolean;
  shouldLockExplanation: boolean;
  shouldDisableExplanation: boolean;
}

/**
 * Result from loadQuestionFromRouteChange.
 */
export interface RouteChangeQuestionResult {
  success: boolean;
  question: QuizQuestion | null;
  options: Option[];
  explanation: string;
  totalQuestions: number;
  hasValidSelections: boolean;
}
