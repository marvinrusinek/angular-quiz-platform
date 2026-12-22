import { swallow } from '@shared/utils/error-logging';

/**
 * What isQuestionScoredAt needs to know. QuizNavigationService supplies it
 * from its collaborators, so this file stays free of injection and state.
 */
export interface ScoredQuestionSources {
  /**
   * Correct-answer flags by question index. Scoring keys them by the ORIGINAL
   * (source) index, which differs from the display index when shuffled.
   */
  correctness: { get(index: number): boolean | undefined } | null | undefined;
  /** True when the questions are shown in a shuffled order. */
  isShuffled: () => boolean;
  /** The current quiz id ('' when unknown). */
  quizId: () => string;
  /** The last quiz id kept in storage ('' when none). */
  lastQuizId: () => string;
  /** Maps a display index to the original index, when the quiz knows it. */
  toOriginalIndex: (
    quizId: string,
    displayIndex: number
  ) => number | null | undefined;
}

/**
 * Whether a question was actually scored correct. A direct hit on `index`
 * counts. Otherwise, when shuffled, the display index is mapped to its
 * original index and that is checked. Missing scoring data, an unknown quiz
 * id, an unusable mapping or a failing lookup all mean "not scored".
 */
export function isQuestionScoredAt(
  index: number,
  sources: ScoredQuestionSources
): boolean {
  if (sources.correctness?.get?.(index) === true) return true;

  try {
    if (!sources.isShuffled()) return false;

    const quizId = sources.quizId() || sources.lastQuizId();
    if (!quizId) return false;

    const originalIndex = sources.toOriginalIndex(quizId, index);
    if (typeof originalIndex === 'number' && originalIndex >= 0) {
      return sources.correctness?.get?.(originalIndex) === true;
    }
  } catch (err: unknown) {
    swallow('quiz-navigation.service.ts', err);
  }

  return false;
}
