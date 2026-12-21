import { inject } from '@angular/core';
import { CanActivateFn, Router, UrlTree } from '@angular/router';

import { BackendInterviewResultService } from '@features/interview/services/backend-interview-result.service';

/**
 * Guards `/interview/results/:sessionId`.
 *
 * Uses the SAME loading pipeline as the Results page, so activating the route
 * costs exactly one `GET /result`: the guard loads, the component renders what
 * the service now holds.
 *
 * Outcomes:
 *   loaded        allow
 *   not-ready     → back to the live session (it is still running)
 *   unavailable   ALLOW — the page shows a retryable state; the reference is
 *                 kept so an outage cannot lock the user out of a finished
 *                 assessment
 *   malformed     ALLOW — the page shows a safe error rather than a blank
 *   unauthorized  → builder (the invalid v2 reference has been cleared)
 *   none          → builder
 */
export const backendInterviewResultGuard: CanActivateFn = async (
  route
): Promise<boolean | UrlTree> => {
  const results = inject(BackendInterviewResultService);
  const router = inject(Router);
  const toBuilder = (): UrlTree => router.createUrlTree(['/interview']);

  const sessionId = route.paramMap.get('sessionId') ?? '';
  if (!sessionId) return toBuilder();

  const outcome = await results.load(sessionId);

  switch (outcome.kind) {
    case 'loaded':
    case 'unavailable':
    case 'malformed':
      return true;
    case 'not-ready':
      // The assessment has not been submitted — send the user back to it
      // rather than showing an empty results page.
      return router.createUrlTree(['/interview/session', sessionId]);
    case 'unauthorized':
    case 'none':
    default:
      return toBuilder();
  }
};
