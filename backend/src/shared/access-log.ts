import type { Request, RequestHandler, Response } from 'express';

import { logger } from './logger';

/** The routine liveness probe: logged only when it FAILS, so uptime checks do not fill the log. */
const HEALTH_ROUTE = '/api/health';

/**
 * Remembers the mount path of the API routers (`/api`) for the request. Express puts `req.baseUrl` back to empty as soon as a router is left,
 * which happens before the response is written for any request that fails through `next(err)`, so by the time the access log or the error
 * handler runs it can no longer be read from the request. Install it at the SAME path the routers are mounted at, before them.
 */
export const captureRouteBase: RequestHandler = (req, res, next): void => {
  res.locals['routeBase'] = req.baseUrl;
  next();
};

/**
 * The route TEMPLATE the request matched (`/api/quizzes/:quizId/check`), never the raw URL: the URL carries quiz and session ids and a query
 * string. A request that matched no route (404, a CORS preflight answered by the cors middleware) is `UNMATCHED`.
 */
export function routeTemplate(
  req: Pick<Request, 'baseUrl' | 'route'>,
  res?: Pick<Response, 'locals'>
): string {
  const path: unknown = req.route?.path;
  if (typeof path !== 'string') return 'UNMATCHED';
  const captured: unknown = res?.locals['routeBase'];
  const base = typeof captured === 'string' ? captured : (req.baseUrl ?? '');
  return `${base}${path}`;
}

/**
 * One structured log line per request, when its response has been sent: timestamp, level, requestId, method, route, status, durationMs.
 * `info` for 1xx-3xx, `warn` for 4xx, `error` for 5xx. Nothing from the request or the response (no body, header, query string, credential,
 * receipt or token) is read, only the method, the matched route template, the status code and the elapsed time.
 *
 * The request ID is read from `res.locals`, not from the AsyncLocalStorage store, because 'finish' listeners run outside that store.
 */
export const accessLog: RequestHandler = (req, res, next): void => {
  const startedAt = process.hrtime.bigint();
  res.once('finish', () => {
    const status = res.statusCode;
    const route = routeTemplate(req, res);
    if (route === HEALTH_ROUTE && status < 400) return;
    const durationMs = Math.round(Number(process.hrtime.bigint() - startedAt) / 1e5) / 10;
    const fields = {
      requestId: typeof res.locals['requestId'] === 'string' ? (res.locals['requestId'] as string) : undefined,
      method: req.method.slice(0, 16),
      route,
      status,
      durationMs
    };
    if (status >= 500) logger.error('request completed', fields);
    else if (status >= 400) logger.warn('request completed', fields);
    else logger.info('request completed', fields);
  });
  next();
};
