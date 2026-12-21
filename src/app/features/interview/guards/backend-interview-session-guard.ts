import { inject } from '@angular/core';
import { CanActivateFn, Router, UrlTree } from '@angular/router';

import { BackendInterviewResultService } from '@features/interview/services/backend-interview-result.service';
import { BackendInterviewSessionService } from '@features/interview/services/backend-interview-session.service';
import { InterviewSessionReferenceStorage } from '@features/interview/services/interview-session-reference.storage';

/**
 * THE single hydration pipeline for `/interview/session/:sessionId`.
 *
 * Resume happens here and nowhere else — the component reads already-hydrated
 * state, so there is exactly one HTTP call per navigation.
 *
 * Outcomes:
 *   active        allow
 *   none          no stored reference        → builder
 *   mismatch      route id ≠ stored id       → builder (reference kept: it may
 *                                              belong to a different, valid tab)
 *   unauthorized  reference already cleared  → builder
 *   submitted     the resume call only CLAIMS this (409 CONFLICT), and
 *   expired       (409 SESSION_EXPIRED) is a session past its deadline that
 *                 nothing has finalized yet. Neither is taken on trust: the
 *                 authenticated result endpoint confirms (and, for an expired
 *                 session, finalizes) it. Confirmed → results. Dead credential
 *                 → builder. Anything it cannot confirm → ALLOW, and the
 *                 component shows its retry card. Never a redirect on a guess,
 *                 so a stray 409 cannot ping-pong with the Results guard.
 *   unavailable   ALLOW — the component shows a retry state; the reference is
 *                 deliberately preserved so a transient outage cannot destroy a
 *                 live assessment
 */
export const backendInterviewSessionGuard: CanActivateFn = async (
  route
): Promise<boolean | UrlTree> => {
  const session = inject(BackendInterviewSessionService);
  const results = inject(BackendInterviewResultService);
  const storage = inject(InterviewSessionReferenceStorage);
  const router = inject(Router);
  const toBuilder = (): UrlTree => router.createUrlTree(['/interview']);

  const routeSessionId = route.paramMap.get('sessionId') ?? '';
  const reference = storage.read();

  if (!reference) return toBuilder();

  // A route id that does not match the stored reference is not authorized by
  // it. The reference is left intact rather than destroyed on the strength of
  // a URL someone may have typed.
  if (routeSessionId !== reference.sessionId) return toBuilder();

  const outcome = await session.resumeFromStoredReference();

  switch (outcome.kind) {
    case 'active':
    case 'unavailable':
      return true;
    case 'submitted':
    case 'expired': {
      const verdict = await results.confirmFinished();
      if (verdict.kind === 'results') {
        return router.createUrlTree(['/interview/results', verdict.sessionId]);
      }
      if (verdict.kind === 'builder') return toBuilder();
      return true; // unresolved: the component renders the retry card
    }
    case 'unauthorized':
    case 'none':
    default:
      return toBuilder();
  }
};
