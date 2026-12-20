# Request IDs and structured logging (T7)

Status: DEPLOYED 2026-12-20 (Node on Render, Spring on Oracle image `3a96d9a076c9`, frontend gh-pages `bb0d0c19` from main `3a96d9a0`). Deploy order used: both backends first, then the frontend (the frontend only READS the header, so it works with or without it).

## What it does
- **Every response** from either backend carries `X-Request-Id`: a fresh, server-generated UUID (`crypto.randomUUID()` on Node, `UUID.randomUUID()` on Spring). It is random and derived from nothing about the user, the session or the receipts.
- **An `X-Request-Id` sent by the client is ignored.** Accepting it would let a caller forge or collide IDs and inject text into the logs. The client never sends one, so there is **no new request header and no extra CORS preflight**.
- **CORS:** both backends add `X-Request-Id` to `Access-Control-Expose-Headers` (Node `exposedHeaders`, Spring `setExposedHeaders`) so the browser may read it. The allowed origins and the allowed REQUEST headers are unchanged, and a disallowed origin still gets no CORS headers at all.
- **Angular:** the existing `apiErrorInterceptor` reads the header from a FAILED response of one of our backends and adds it, if it is UUID-shaped, to its existing dev-only diagnostic record. A missing or malformed header is ignored. Nothing is logged in production builds (unchanged).

## The log line
One JSON line per API request when its response is sent, with the same field names and types on both backends:

| field | Node | Spring |
|---|---|---|
| `timestamp` | ISO 8601 UTC | ISO 8601 with offset (property `logging.structured.json.rename[@timestamp]=timestamp`) |
| `level` | `INFO` / `WARN` / `ERROR` (1xx-3xx / 4xx / 5xx) | same |
| `message` | `request completed` | same |
| `requestId` | the UUID | the UUID (from the MDC) |
| `method` | `GET` | `GET` |
| `route` | the matched route TEMPLATE, `/api/quizzes/:quizId/check`, or `UNMATCHED` | same (`{id}` is written `:id`; the catch-all `/**` is `UNMATCHED`) |
| `status` | number | number |
| `durationMs` | number (one decimal) | number (one decimal) |

Spring's JSON also has `logger_name` and `thread_name`. Every other log line written while a request is in flight (an unexpected error, a response blocked by the policy guard) carries the same `requestId`.

**Never logged:** the raw URL or path, the query string, request or response bodies, any header (Authorization, receipts, finalization proofs, idempotency keys, cookies), tokens, or personal data. Only the route template is logged, because the raw path carries quiz and session IDs.
**Not logged:** a successful `/api/health` (so uptime probes do not fill the log). A FAILED health check (status 400+) is logged.

## Exception logging
- **Node:** an unexpected error is one structured line: `errorType` (the class name), `code` (a short code if it has one), `detail` (the message passed through `sanitizeLogText`: emails, `Key (col)=(value)` details, quoted SQL values, URL query strings, UUIDs, session IDs and long token-like strings are replaced, text is flattened and cut to 200 characters), plus `method` and `route`. The stack is included only outside production. The response-guard, database idle-client and certificate-outbox error logs use the same shape. (Startup-only logs, such as migrations failing at boot, are unchanged.)
- **Spring:** the one place that logs a caught exception (`InterviewSessionController`) already logged only class names and stack locations, never a message; unchanged. The response-policy guard now logs the route template instead of the raw URI.

## Where it runs
- **Node (Render):** stdout/stderr, one JSON object per line.
- **Spring, development:** human-readable (default), with the request ID shown after the level (`logging.pattern.correlation`).
- **Spring, production (Oracle, behind Caddy):** `LOGGING_STRUCTURED_FORMAT_CONSOLE=logstash` is set in `deploy/oracle/compose.yaml` (Spring Boot 4.1.1 structured logging). Caddy passes response headers through unchanged and keeps its own JSON access log (it has no request ID of its own, so correlate by time and route).
- `render.yaml` (repository root) was not changed (the Render Spring service is not the current production).

## Finding a request
A user or the dev console reports an ID (the dev log line from the Angular interceptor, or the `X-Request-Id` response header in the browser's network panel). Search that UUID in the backend's log: the access line gives method, route, status and duration, and any error line of the same request carries the same `requestId`. On Oracle: `docker compose logs spring | grep <uuid>`.

## Design notes and traps found while building it
- **Filter order (Spring):** `RequestLoggingFilter` is `HIGHEST_PRECEDENCE + 1`: after `SecurityHeadersFilter` (`HIGHEST_PRECEDENCE`, so no tie to break) and before the CORS filter (`+ 5`), so a preflight, an oversized request and a blocked response all carry an ID. Node installs `requestContext` and `accessLog` first, before the security headers and CORS.
- **`ResponsePolicyGuardFilter.reset()` (Spring)** clears every header set earlier in the chain; it already re-applied the security headers and now re-applies `X-Request-Id` from the MDC (tested).
- **Route template (Node):** Express restores `req.baseUrl` to empty once a request leaves a router via `next(err)`, so the log said `/interview-sessions/:sessionId` instead of `/api/interview-sessions/:sessionId`. `captureRouteBase` records the mount path at `/api` and `routeTemplate()` uses it.
- **Cleanup and isolation:** Node uses `AsyncLocalStorage` (one store per request, nothing to clean up); Spring removes the MDC entry in a `finally` that also runs when the chain throws (such an exception is logged as a 500 and rethrown unchanged). Both are tested with dozens of concurrent requests.
- **Spring property binding:** a property key containing `@` needs bracket syntax (`rename[@timestamp]`); the dotted form silently did nothing.

## Tests
Node `backend/test/request-logging.test.ts` (27 tests); Spring `RequestLoggingFilterTest` (11 tests: IDs, ignored inbound header, CORS exposure and unchanged request-header permissions, JSON field names and types, route templates, secrets never logged, health rule, 48 concurrent requests, exception path, guard-blocked response); Angular `api-error.interceptor.spec.ts` (request-ID cases). Existing suites: Spring CORS, security-headers, size-limit and response-policy suites; the whole Node backend suite.
