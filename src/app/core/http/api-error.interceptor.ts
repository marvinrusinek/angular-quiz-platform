import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';

import {
  API_BASE_URL,
  INTERVIEW_API_BASE_URL
} from '@core/tokens/api-base-url.token';
import { API_TARGET, ApiTarget, matchBackendUrl } from '@core/http/api-target';
import { swallow } from '@shared/utils/error-logging';

/**
 * Centralized, DEV-ONLY diagnostic logging for requests to this app's own
 * backend APIs — Node/Topic Quiz (`API_BASE_URL`) and Spring/Interview Mode
 * (`INTERVIEW_API_BASE_URL`).
 *
 * ── What this deliberately does NOT do ─────────────────────────────
 *
 * Every consumer of HttpClient in this app already owns its own error
 * handling: `topic-quiz-metadata.service.ts` and `topic-quiz-resources.service.ts`
 * fail SOFT to an empty list; `api-verdict.adapter.ts`, `topic-quiz-attempt.service.ts`,
 * `topic-quiz-questions.service.ts`, `practice-verdict.service.ts`, and
 * `interview-api.service.ts` fail CLOSED with their own typed, rethrown
 * error, and none of them fall back to a local answer key. This interceptor
 * does not map errors, does not retry, does not cache, does not fabricate a
 * fallback response, and does not change which of those two behaviors any
 * consumer gets — it only OBSERVES a failure long enough to log sanitized,
 * non-sensitive context, then rethrows the EXACT SAME error object so every
 * existing `.pipe(catchError(...))` downstream keeps working exactly as
 * before. It never retries against the OTHER configured base either — a
 * request that fails against Node is never silently reattempted against
 * Spring, or vice versa.
 *
 * ── What is safe to log, and what never is ──────────────────────────
 *
 * Only HTTP method, the request path with the base URL and query string
 * stripped, the HTTP status, and a coarse status classification. Never the
 * request body (selections, receipts), never response bodies, never
 * headers/tokens, never query parameters. Logging goes through `swallow()`,
 * the app's existing dev-only diagnostic logger — a no-op in production
 * builds, so this introduces no production console noise.
 */
/**
 * The response header both backends use to return a request's ID (server-generated UUID). The client NEVER sends one (no new request header, so
 * no extra CORS preflight); it only reads it, to put it next to a failure in the dev log so the failure can be found in the server's log.
 */
const REQUEST_ID_HEADER = 'X-Request-Id';
const REQUEST_ID_SHAPE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The request ID of a failed response, or null when the header is missing (an older backend, a proxy error, a network failure) or not UUID-shaped. */
function readRequestId(error: HttpErrorResponse): string | null {
  const value = error.headers?.get(REQUEST_ID_HEADER);
  return value && REQUEST_ID_SHAPE.test(value) ? value : null;
}

export const apiErrorInterceptor: HttpInterceptorFn = (req, next) => {
  const bases: Record<ApiTarget, string> = {
    node: inject(API_BASE_URL),
    spring: inject(INTERVIEW_API_BASE_URL)
  };

  // Only requests to one of THIS app's own backend APIs are observed, and the real URL decides (parsed origin and path boundary, see
  // matchBackendUrl), never a string prefix. API_TARGET is only a hint from the calling service: a tag that disagrees with the URL, an
  // unrelated destination and a backend that is not configured in this build (empty base) are all simply not observed. In every case the
  // request goes out untouched.
  const observed = resolveObservedBackend(
    req.url,
    req.context.get(API_TARGET),
    bases
  );
  if (!observed) {
    return next(req);
  }

  return next(req).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse) {
        const requestId = readRequestId(error);
        swallow('apiErrorInterceptor', {
          method: req.method,
          path: observed.path,
          status: error.status,
          classification: classifyStatus(error.status),
          ...(requestId ? { requestId } : {})
        });
      }
      // Rethrow the ORIGINAL, untouched error — this interceptor never
      // replaces, wraps, or suppresses a failure.
      return throwError(() => error);
    })
  );
};

/**
 * Which backend, if any, is this request really for, and what is its path below that backend's base (query string dropped; query params may
 * carry sensitive values)? A tagged request is checked against the tagged backend only (a mismatch means not observed); an untagged request
 * falls back to the URL alone, Node first and then Spring, exactly as before but with the strict URL match.
 */
function resolveObservedBackend(
  url: string,
  tag: ApiTarget | null,
  bases: Record<ApiTarget, string>
): { readonly target: ApiTarget; readonly path: string } | null {
  if (tag) {
    const path = matchBackendUrl(url, bases[tag] ?? '');
    return path === null ? null : { target: tag, path };
  }
  for (const target of ['node', 'spring'] as const) {
    const path = matchBackendUrl(url, bases[target]);
    if (path !== null) return { target, path };
  }
  return null;
}

/** A coarse, non-sensitive failure classification for diagnostics only. */
function classifyStatus(status: number): string {
  if (status === 0) return 'network-or-cors';
  if (status === 401 || status === 403) return 'auth';
  if (status === 404) return 'not-found';
  if (status >= 500) return 'server-error';
  if (status >= 400) return 'client-error';
  return 'unknown';
}
