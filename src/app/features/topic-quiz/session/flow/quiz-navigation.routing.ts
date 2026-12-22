import type { ActivatedRouteSnapshot } from '@angular/router';

/**
 * Pure routing helpers for QuizNavigationService: reading the quiz id and
 * question number from route snapshots, building the question and Results
 * URLs, and the offset / landed-index arithmetic. No injection, no state.
 *
 * The route question number is 1-based (it is what the URL shows); the
 * indexes used elsewhere in the app are 0-based.
 */

/** Root of the router's snapshot tree, read lazily (only when needed). */
type SnapshotRoot = () => ActivatedRouteSnapshot | null;

/** `/quiz/question/<quizId>/<index + 1>` for a 0-based question index. */
export function questionRouteUrl(quizId: string, index: number): string {
  return `/quiz/question/${quizId}/${index + 1}`;
}

/** `/quiz/results/<quizId>`. */
export function resultsRouteUrl(quizId: string): string {
  return `/quiz/results/${quizId}`;
}

/**
 * The quiz id of the route the app is on: the active route's own param first,
 * then the snapshot tree walked from its root down through `firstChild`.
 */
export function readQuizIdFromRoute(
  active: ActivatedRouteSnapshot,
  root: SnapshotRoot
): string | null {
  const direct = active.paramMap.get('quizId');
  if (direct) return direct;

  let snapshot: ActivatedRouteSnapshot | null = root();
  while (snapshot) {
    const value = snapshot.paramMap?.get('quizId');
    if (value) return value;
    snapshot = snapshot.firstChild ?? null;
  }

  return null;
}

/**
 * The 1-based question number of the route the app is on, or null when no
 * route carries a valid one. Same order as the quiz id: the active route
 * first, then the snapshot tree from its root. Only a positive integer
 * counts; anything else is skipped and the walk continues.
 */
export function readQuestionNumberFromRoute(
  active: ActivatedRouteSnapshot,
  root: SnapshotRoot
): number | null {
  const fromActiveRoute = active.paramMap.get('questionIndex');
  const parsedFromActiveRoute = Number.parseInt(fromActiveRoute ?? '', 10);
  if (Number.isFinite(parsedFromActiveRoute) && parsedFromActiveRoute > 0) {
    return parsedFromActiveRoute;
  }

  let snapshot: ActivatedRouteSnapshot | null = root();
  while (snapshot) {
    const value = snapshot.paramMap?.get('questionIndex');
    const parsed = Number.parseInt(value ?? '', 10);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
    snapshot = snapshot.firstChild ?? null;
  }

  return null;
}

/**
 * The 0-based question index to navigate to, `offset` questions away from the
 * current 1-based route question, or null when that would be before the
 * first question (only the lower bound is checked here).
 */
export function offsetTargetIndex(
  currentRouteNumber: number,
  offset: number
): number | null {
  const targetRouteNumber = currentRouteNumber + offset;
  return targetRouteNumber < 1 ? null : targetRouteNumber - 1;
}

/**
 * 0-based index of the question the router actually settled on: the one the
 * URL names (the requested one unless a guard redirected), or the requested
 * index when the URL names none.
 */
export function landedQuestionIndex(
  url: string | null | undefined,
  requestedIndex: number
): number {
  const match = /\/quiz\/question\/[^/?#]+\/(\d+)/.exec(url ?? '');
  const landedRoute = match ? Number.parseInt(match[1], 10) : NaN;
  return Number.isFinite(landedRoute) && landedRoute >= 1
    ? landedRoute - 1
    : requestedIndex;
}

/** Where a resolved quiz id came from. */
export type QuizIdSource =
  | 'override'
  | 'service'
  | 'cache'
  | 'route'
  | 'storage';

/** Everything quiz-id resolution may consult; the last two are read lazily. */
export interface QuizIdSources {
  /** An id the caller insists on. */
  override?: string;
  /** The quiz service's current id. */
  service: string | null | undefined;
  /** The id this navigation service last used. */
  cached: string;
  /** The id on the current route, if any (only called when reached). */
  fromRoute: () => string | null;
  /** The id kept in storage, if any (only called when reached). */
  fromStorage: () => string | null;
}

/**
 * Picks the quiz id to use, in this precedence: override, the quiz service's
 * id, the cached id, the route, then storage. A later source is consulted
 * only when every earlier one is empty. Returns where the id came from, so
 * the caller can apply the matching side effects, or null when none has one.
 */
export function resolveQuizId(
  sources: QuizIdSources
): { quizId: string; source: QuizIdSource } | null {
  if (sources.override) {
    return { quizId: sources.override, source: 'override' };
  }
  if (sources.service) {
    return { quizId: sources.service, source: 'service' };
  }
  if (sources.cached) {
    return { quizId: sources.cached, source: 'cache' };
  }

  const routeQuizId = sources.fromRoute();
  if (routeQuizId) return { quizId: routeQuizId, source: 'route' };

  const stored = sources.fromStorage();
  if (stored) return { quizId: stored, source: 'storage' };

  return null;
}
