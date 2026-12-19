import type { QuestionVerdictPhase } from '../../services/verdict/question-verdict.types';

/**
 * Is the Next button enabled? The click-time / reactive button state, unless the backend verdict blocks progression (the verdict wins).
 *
 * TODO #81: an EXPIRED question is over and never blocks progression, so Next is open for it whatever the reactive state says. After a refresh that state can read
 * "disabled" (the load flag is still up when the answered state changes, which the reactive Next stream turns into "off"); that was the unanswered multiple-answer
 * question left with a disabled Next. Derived from the verdict only: nothing is stored.
 */
export function isNextEnabled(
  buttonEnabled: boolean,
  verdictBlocksProgression: boolean,
  phase: QuestionVerdictPhase | null | undefined
): boolean {
  if (verdictBlocksProgression) return false;
  return buttonEnabled || phase === 'expired';
}
