import { SK_RESULTS_REACHED_ATTEMPT } from '@shared/constants/session-keys';
import { swallow } from '@shared/utils/error-logging';

type GetAttemptId = () => string;

/**
 * The Results round-trip marker belongs to one quiz and one attempt.
 * Keep its persisted format compatible with QuizService.hasValidResultFor.
 * A new attempt invalidates an older marker without deleting it.
 */
function resultsReachedToken(quizId: string, getAttemptId: GetAttemptId): string {
  return `${quizId}|${getAttemptId()}`;
}

/** Preserve the component's existing best-effort write on entry to Results. */
export function writeResultsReachedMarker(
  quizId: string,
  getAttemptId: GetAttemptId
): void {
  try {
    sessionStorage.setItem(
      SK_RESULTS_REACHED_ATTEMPT,
      resultsReachedToken(quizId, getAttemptId)
    );
  } catch (err: unknown) {
    swallow('quiz.component#markResultsReached', err);
  }
}

/**
 * Preserve the component's existing read contract, including lazy attempt
 * lookup (only when a marker exists). This is not the Results route guard.
 */
export function hasResultsReachedMarker(
  quizId: string,
  getAttemptId: GetAttemptId
): boolean {
  if (!quizId) return false;

  try {
    const stored = sessionStorage.getItem(SK_RESULTS_REACHED_ATTEMPT);
    return !!stored && stored === resultsReachedToken(quizId, getAttemptId);
  } catch (err: unknown) {
    swallow('quiz.component#hasReachedResultsThisAttempt', err);
    return false;
  }
}
