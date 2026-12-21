import { inject } from '@angular/core';
import { CanActivateFn, Router, UrlTree } from '@angular/router';

import { QuizService } from '@features/topic-quiz/session/data/quiz.service';

/**
 * Protects Topic Quiz Results (`quiz/results/:quizId`). A direct or stale
 * navigation to this route — a different quiz than the one actually
 * completed, or no completed attempt at all — must not render or record a
 * result for that quizId; see `QuizService.hasValidResultFor` for exactly
 * what counts as a legitimate completed result.
 *
 * An invalid request never activates the route (returns a UrlTree instead of
 * navigating imperatively), so ResultsComponent never mounts for it at all.
 */
export const quizResultGuard: CanActivateFn = (route): boolean | UrlTree => {
  const quizService = inject(QuizService);
  const router = inject(Router);

  const quizId = route.paramMap.get('quizId') ?? '';
  if (!quizId) return router.createUrlTree(['/quiz']);

  if (quizService.hasValidResultFor(quizId)) return true;

  // No valid completed attempt for THIS quiz — send the user somewhere
  // safe and sensible for it, never Quiz Selection's generic redirect
  // (which would discard the quizId the URL was actually asking about).
  return router.createUrlTree(['/quiz/intro', quizId]);
};
