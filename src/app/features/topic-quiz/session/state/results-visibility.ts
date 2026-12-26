import { QUESTION_ROUTE_REGEX } from '@shared/constants/route-patterns';

/**
 * Where the user is in the quiz, and whether Show Results is offered there.
 *
 * Pure rules only: no signals, services, storage or `window`. The caller reads every reactive value itself and passes plain values (or
 * thunks for what must stay LAZY), so Angular's dependency tracking is exactly what it was when this logic lived in the component.
 *
 * Indexing: every index here is ZERO-based, except the number in the route, which is ONE-based.
 * Visibility is not eligibility: whether Results may actually be OPENED (no check in flight or failed) is decided elsewhere.
 */

/**
 * The 0-based question index named by a URL path (`/question/<quizId>/<oneBased>`), or -1 when the path does not name one: no match, 0,
 * a negative or a non-finite number. The URL is the authority for "which question am I on" while a rebuilt component settles.
 */
export function questionIndexFromPath(pathname: string): number {
  const match = pathname.match(QUESTION_ROUTE_REGEX);
  if (!match) return -1;
  const oneBased = Number(match[1]);
  return Number.isFinite(oneBased) && oneBased >= 1 ? oneBased - 1 : -1;
}

/**
 * Is this the last question? Either the component's own index or the URL's names it (the URL can be right while the component's index
 * still reads 0, e.g. on browser Back from Results). With no questions known (total 0) nothing is last.
 */
export function isLastQuestionPosition(
  effectiveTotal: number,
  idx: number,
  urlIdx: number
): boolean {
  return (
    effectiveTotal > 0 &&
    (idx === effectiveTotal - 1 || urlIdx === effectiveTotal - 1)
  );
}

export interface ShowResultsInputs {
  readonly effectiveTotal: number;
  readonly idx: number;
  readonly urlIdx: number;
  /** Has the user already been to Results for this attempt? Read ONLY on the last question (it reads storage). */
  readonly hasReachedResults: () => boolean;
  /** Is the last question's own answer verified (or authoritatively expired)? Read ONLY when the marker did not decide it. */
  readonly canSubmitFinal: () => boolean;
}

/**
 * Is the Show Results button OFFERED? Only on the last question, and then:
 *  - after a round trip to Results in this attempt, before anything else (coming back, this must not wait for the rebuilt component's
 *    question payload), else
 *  - once the last question's own answer is verified. A pending or failed check on it keeps the button hidden.
 * The two thunks are called in that order and only when reached, so a caller's reactive reads happen exactly as before.
 */
export function shouldShowResults(i: ShowResultsInputs): boolean {
  if (!isLastQuestionPosition(i.effectiveTotal, i.idx, i.urlIdx)) return false;
  if (i.hasReachedResults()) return true;
  return i.canSubmitFinal();
}

/**
 * The question index to restore the Show Results message for after a return from Results: the URL's index when it names one, else the
 * component's, and only when that is the last question. Null when there is nothing to restore (no questions, or not the last one).
 * Deliberately not the same test as `isLastQuestionPosition`: this one picks ONE index (URL first) and compares only that.
 */
export function returnedToLastQuestionIndex(
  urlIdx: number,
  signalIdx: number,
  total: number
): number | null {
  if (total <= 0) return null;
  const idx = urlIdx >= 0 ? urlIdx : signalIdx;
  return idx === total - 1 ? idx : null;
}
