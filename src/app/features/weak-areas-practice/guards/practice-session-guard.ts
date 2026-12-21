import { inject } from '@angular/core';
import { CanActivateFn, Router, UrlTree } from '@angular/router';

import { PracticeSessionService } from '@features/weak-areas-practice/services/practice-session.service';

/**
 * Protects the Weak Areas Practice route. Access requires a generated session
 * with at least one question — the session is created by the "Practice Weak
 * Areas" action, never by navigating to the URL.
 *
 * A refresh still passes: PracticeSessionService rehydrates its sessionStorage
 * snapshot on construction, so `hasSession()` is already true by the time the
 * guard runs. Direct or stale access redirects to Quiz Selection (`/quiz`, the
 * real Quiz Selection screen) rather than silently generating a session the user
 * did not ask for.
 *
 * A SUBMITTED session is sent forward to Results instead: pressing browser Back
 * from Results must not drop the user into a finished session they can no longer
 * answer.
 */
export const practiceSessionGuard: CanActivateFn = (): boolean | UrlTree => {
  const session = inject(PracticeSessionService);
  const router = inject(Router);

  if (session.hasSession()) return true;
  if (session.hasResult()) return router.createUrlTree(['/practice/results']);
  return router.createUrlTree(['/quiz']);
};
