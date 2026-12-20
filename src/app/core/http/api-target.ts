import { HttpContext, HttpContextToken } from '@angular/common/http';

/**
 * Which of this app's two backends a request is meant for: `node` (Topic Quiz, certificates, practice: `API_BASE_URL`) or `spring` (Interview
 * Mode: `INTERVIEW_API_BASE_URL`).
 */
export type ApiTarget = 'node' | 'spring';

/**
 * Request METADATA set by the API services: "this request is meant for that backend". It is a hint for interceptors, never proof of where the
 * request actually goes (the URL decides that, see {@link matchBackendUrl}): an interceptor must still check the real URL against the backend it
 * is about to treat the request as, and must leave the request alone (not block it, not change it) when the tag and the URL disagree. Anything
 * security-related has to keep its own destination check and must not rely on this token.
 */
export const API_TARGET = new HttpContextToken<ApiTarget | null>(() => null);

/** The `context` option for an `HttpClient` call: `this.http.get(url, { context: apiContext('node') })`. */
export function apiContext(target: ApiTarget): HttpContext {
  return new HttpContext().set(API_TARGET, target);
}

/** Where relative URLs and relative base URLs are resolved from: the page when there is one (browser, jsdom), else a fixed dummy origin. */
function resolutionBase(): string {
  return typeof location !== 'undefined' && location.href
    ? location.href
    : 'http://localhost/';
}

/**
 * Is `url` a request to the backend whose base URL is `base`? Compares PARSED values, not strings: the origin (scheme, host and port) must be
 * equal, and the path must be the base path itself or lie below it at a `/` boundary. So `https://api.example.com.evil.test/api/x`, a
 * `user@host` trick, `/api-other/x`, a `..` escape and a non-http(s) scheme are all NOT inside `https://api.example.com/api`.
 *
 * Returns the path relative to the base (`/quizzes/x/check`; the query string and fragment are dropped, they can carry sensitive values), or
 * `null` when the URL is not under the base, when the base is empty (that backend is not configured in this build) or when either value
 * cannot be parsed.
 */
export function matchBackendUrl(url: string, base: string): string | null {
  if (!base || !url) return null;
  let parsedBase: URL;
  let parsedUrl: URL;
  try {
    const ref = resolutionBase();
    parsedBase = new URL(base, ref);
    parsedUrl = new URL(url, ref);
  } catch {
    return null;
  }
  const httpScheme = (u: URL): boolean =>
    u.protocol === 'http:' || u.protocol === 'https:';
  if (!httpScheme(parsedBase) || !httpScheme(parsedUrl)) return null;
  if (parsedUrl.origin !== parsedBase.origin) return null;

  const basePath = parsedBase.pathname.replace(/\/+$/, '');
  const path = parsedUrl.pathname;
  if (path === basePath) return '/';
  if (!path.startsWith(basePath + '/')) return null;
  return path.slice(basePath.length);
}
