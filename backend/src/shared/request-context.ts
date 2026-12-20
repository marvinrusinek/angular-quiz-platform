import { AsyncLocalStorage } from 'node:async_hooks';
import { randomUUID } from 'node:crypto';
import type { RequestHandler } from 'express';

/** The response header that carries a request's ID, for correlating a failure the user saw with the server's log line. */
export const REQUEST_ID_HEADER = 'X-Request-Id';

interface RequestStore {
  readonly requestId: string;
}

/**
 * Per-request context. AsyncLocalStorage keeps one store per request across every await, so two requests in flight at once can never see each
 * other's ID, and nothing has to be cleaned up: the store simply ends with the request's async chain.
 */
const storage = new AsyncLocalStorage<RequestStore>();

/** The current request's ID, or `undefined` outside a request (startup, the outbox poller). */
export function getRequestId(): string | undefined {
  return storage.getStore()?.requestId;
}

/** Runs `fn` as if it were inside a request with this ID (tests, and any future background job that wants its own ID). */
export function runWithRequestId<T>(requestId: string, fn: () => T): T {
  return storage.run({ requestId }, fn);
}

/**
 * Gives every request a fresh, server-generated UUID (`crypto.randomUUID()`: random, unguessable, derived from nothing about the user, the
 * session or the receipts), returns it in `X-Request-Id`, and makes it available to the logger for the rest of the request.
 *
 * An `X-Request-Id` sent BY the client is deliberately ignored: accepting it would let a caller forge or collide IDs and inject text into
 * the logs, and the client never needs to supply one (so no new request header, and no extra CORS preflight).
 *
 * Install it FIRST, before CORS and the security headers, so that preflights and rejected requests carry an ID as well.
 */
export const requestContext: RequestHandler = (_req, res, next): void => {
  const requestId = randomUUID();
  res.setHeader(REQUEST_ID_HEADER, requestId);
  res.locals['requestId'] = requestId; // 'finish' listeners do not run inside the store, so the access log reads the ID from here
  storage.run({ requestId }, next);
};
