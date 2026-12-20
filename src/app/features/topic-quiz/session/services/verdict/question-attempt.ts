import type { QuestionVerdictService } from '@features/topic-quiz/session/services/verdict/question-verdict.service';
import { verdictStateForDisplayIndex } from '@features/topic-quiz/session/services/verdict/authorized-correctness';

/**
 * Was question `index` ATTEMPTED? Used by Results so a question skipped (never answered) is reported as Unanswered rather than
 * as an incorrect answer.
 *
 * Attempted = the backend has a verdict for it (resolved, a partial attempt with something selected, or expired), or an answer
 * was recorded. A partial attempt is restored from storage after a reload, so it stays attempted. Nothing is invented for a
 * skipped question.
 */
export function wasQuestionAttempted(
  quizService: {
    quizId?: string;
    getQuestionsInDisplayOrder?: unknown;
    userAnswers?: unknown[];
  },
  verdicts: QuestionVerdictService | null | undefined,
  index: number
): boolean {
  const state = verdictStateForDisplayIndex(
    quizService as never,
    index,
    verdicts
  );
  if (state) {
    if (state.phase === 'expired' || state.phase === 'resolved') return true;
    if (state.phase === 'incomplete' && state.selectedOptionTexts.length > 0)
      return true;
  }
  const stored = quizService.userAnswers?.[index];
  return Array.isArray(stored) ? stored.length > 0 : stored != null;
}

/**
 * Was question `index` ANSWERED, for the purpose of completing a quiz? Correct and incorrect answers count, and so does a
 * genuinely recorded partial multi-answer selection. A skipped question does not, and neither does a question that timed
 * out with no recorded selection (an expired verdict alone is not an answer).
 */
export function wasQuestionAnswered(
  quizService: { quizId?: string; getQuestionsInDisplayOrder?: unknown; userAnswers?: unknown[] },
  verdicts: QuestionVerdictService | null | undefined,
  index: number
): boolean {
  const state = verdictStateForDisplayIndex(quizService as never, index, verdicts);
  if (state) {
    if (state.phase === 'resolved') return true;
    if ((state.phase === 'incomplete' || state.phase === 'expired') && state.selectedOptionTexts.length > 0) return true;
  }
  const stored = quizService.userAnswers?.[index];
  return Array.isArray(stored) ? stored.length > 0 : stored != null;
}

/** How many of the quiz's `total` questions were answered (see wasQuestionAnswered). */
export function countAnsweredQuestions(
  quizService: { quizId?: string; getQuestionsInDisplayOrder?: unknown; userAnswers?: unknown[] },
  verdicts: QuestionVerdictService | null | undefined,
  total: number
): number {
  let answered = 0;
  for (let i = 0; i < total; i++) if (wasQuestionAnswered(quizService, verdicts, i)) answered++;
  return answered;
}
