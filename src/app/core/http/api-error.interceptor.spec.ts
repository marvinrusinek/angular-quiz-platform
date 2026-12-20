import { TestBed } from '@angular/core/testing';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import {
  HttpClient,
  HttpErrorResponse,
  provideHttpClient,
  withInterceptors
} from '@angular/common/http';
import { Observable, firstValueFrom } from 'rxjs';

import {
  API_BASE_URL,
  INTERVIEW_API_BASE_URL,
  PROD_API_BASE_URL,
  INTERVIEW_PROD_API_BASE_URL
} from '@core/tokens/api-base-url.token';
import { apiErrorInterceptor } from '@core/http/api-error.interceptor';
import { API_TARGET, apiContext } from '@core/http/api-target';

const BASE = 'http://api.test/api';
const INTERVIEW_BASE = 'http://interview-api.test/api';
const NON_API_URL = 'https://cdn.example.com/some-asset.json';

describe('apiErrorInterceptor', () => {
  let http: HttpClient;
  let backend: HttpTestingController;

  beforeEach(() => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([apiErrorInterceptor])),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: BASE },
        { provide: INTERVIEW_API_BASE_URL, useValue: INTERVIEW_BASE }
      ]
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  it('a successful API response passes through completely unchanged', async () => {
    const promise = firstValueFrom(http.get(`${BASE}/quizzes`));
    backend.expectOne(`${BASE}/quizzes`).flush({ quizzes: ['x'] });
    expect(await promise).toEqual({ quizzes: ['x'] });
  });

  it('an API error is rethrown as the SAME HttpErrorResponse, status and body untouched', async () => {
    const promise = firstValueFrom(
      http.get(`${BASE}/quizzes/does-not-exist/questions`)
    );
    const req = backend.expectOne(`${BASE}/quizzes/does-not-exist/questions`);
    req.flush(
      { message: 'not found' },
      { status: 404, statusText: 'Not Found' }
    );

    await expect(promise).rejects.toBeInstanceOf(HttpErrorResponse);
    await promise.catch((err: HttpErrorResponse) => {
      expect(err.status).toBe(404);
      expect(err.error).toEqual({ message: 'not found' });
    });
  });

  it('preserves the exact original status across a range of failures (400/401/404/500/network)', async () => {
    for (const status of [400, 401, 404, 500, 0] as const) {
      const promise = firstValueFrom(
        http.get(`${BASE}/quizzes/${status}/check`)
      );
      const req = backend.expectOne(`${BASE}/quizzes/${status}/check`);
      if (status === 0)
        req.error(new ProgressEvent('error'), {
          status: 0,
          statusText: 'Unknown Error'
        });
      else req.flush({}, { status, statusText: 'error' });
      await expect(promise).rejects.toMatchObject({ status });
    }
  });

  it('does not touch a non-API request at all (different origin than either configured base)', async () => {
    const promise = firstValueFrom(http.get(NON_API_URL));
    backend.expectOne(NON_API_URL).flush({ ok: true });
    expect(await promise).toEqual({ ok: true });
  });

  it('also recognizes a request to the Interview/Spring base, and rethrows unchanged', async () => {
    const promise = firstValueFrom(
      http.get(`${INTERVIEW_BASE}/interview-sessions/is_1`)
    );
    const req = backend.expectOne(`${INTERVIEW_BASE}/interview-sessions/is_1`);
    req.flush(
      { message: 'not found' },
      { status: 404, statusText: 'Not Found' }
    );

    await expect(promise).rejects.toBeInstanceOf(HttpErrorResponse);
    await promise.catch((err: HttpErrorResponse) => {
      expect(err.status).toBe(404);
      expect(err.error).toEqual({ message: 'not found' });
    });
  });

  it('never logs the request body, response body, or query string — only method/path/status/classification', async () => {
    const logSpy = jest
      .spyOn(console, 'debug')
      .mockImplementation(() => undefined);
    (globalThis as any).__swallowVerbose = true; // force swallow() to log regardless of isDevMode()

    const promise = firstValueFrom(
      http.post(
        `${BASE}/quizzes/dependency-injection/check?token=shouldNeverBeLogged`,
        {
          questionText: 'secret question text',
          selectedOptionTexts: ['secret selection']
        }
      )
    ).catch(() => undefined);

    const req = backend.expectOne(
      `${BASE}/quizzes/dependency-injection/check?token=shouldNeverBeLogged`
    );
    req.flush(
      { serverSecretField: 'should not be logged' },
      { status: 400, statusText: 'error' }
    );
    await promise;

    expect(logSpy).toHaveBeenCalled();
    const loggedText = logSpy.mock.calls
      .flat()
      .map((a) => JSON.stringify(a))
      .join(' ');
    expect(loggedText).not.toContain('secret question text');
    expect(loggedText).not.toContain('secret selection');
    expect(loggedText).not.toContain('should not be logged');
    expect(loggedText).not.toContain('shouldNeverBeLogged');
    expect(loggedText).not.toContain('token=');

    logSpy.mockRestore();
    delete (globalThis as any).__swallowVerbose;
  });

  it('recognizes the REAL production Node and Oracle Spring bases (post-cutover, 2026-09-19)', async () => {
    // Matching only changes ONE observable thing (whether swallow() logs at
    // all) — the error propagates either way — so this must inspect the log
    // side effect, not just the rethrown error, or it would pass even if
    // neither base matched.
    const logSpy = jest
      .spyOn(console, 'debug')
      .mockImplementation(() => undefined);
    (globalThis as any).__swallowVerbose = true;

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([apiErrorInterceptor])),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: PROD_API_BASE_URL },
        {
          provide: INTERVIEW_API_BASE_URL,
          useValue: INTERVIEW_PROD_API_BASE_URL
        }
      ]
    });
    const realHttp = TestBed.inject(HttpClient);
    const realBackend = TestBed.inject(HttpTestingController);

    const nodePromise = firstValueFrom(
      realHttp.get(`${PROD_API_BASE_URL}/quizzes`)
    ).catch(() => undefined);
    realBackend
      .expectOne(`${PROD_API_BASE_URL}/quizzes`)
      .flush({}, { status: 500, statusText: 'error' });
    await nodePromise;

    const springPromise = firstValueFrom(
      realHttp.get(`${INTERVIEW_PROD_API_BASE_URL}/interview-sessions/is_1`)
    ).catch(() => undefined);
    realBackend
      .expectOne(`${INTERVIEW_PROD_API_BASE_URL}/interview-sessions/is_1`)
      .flush({}, { status: 500, statusText: 'error' });
    await springPromise;

    realBackend.verify();
    expect(logSpy).toHaveBeenCalledTimes(2);

    logSpy.mockRestore();
    delete (globalThis as any).__swallowVerbose;
  });

  // Production-quiet behavior itself (isDevMode() === false silences
  // console output) is owned entirely by swallow() in error-logging.ts,
  // which this interceptor deliberately reuses rather than re-implementing.
  // Angular's isDevMode() is a frozen export that cannot be mocked from a
  // spec, so that gate is not re-derived here; what belongs to THIS
  // interceptor's contract is only that it logs THROUGH swallow() and
  // nothing else, which the "never logs ... only method/path/status" test
  // above already proves by forcing the gate open via __swallowVerbose.
});

describe('apiErrorInterceptor: API_TARGET is a hint, the real URL decides', () => {
  const NODE = 'http://api.test/api';
  const SPRING = 'http://interview-api.test/api';

  let http: HttpClient;
  let backend: HttpTestingController;
  let logSpy: jest.SpyInstance;

  function setup(
    bases: { node: string; spring: string } = { node: NODE, spring: SPRING }
  ): void {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([apiErrorInterceptor])),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: bases.node },
        { provide: INTERVIEW_API_BASE_URL, useValue: bases.spring }
      ]
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
  }

  /** Runs one request that fails with a 500; reports whether the interceptor observed it (swallow() logged), what the backend received and what the caller got. */
  async function failing(url: string, make: () => Observable<unknown>) {
    logSpy.mockClear();
    const caught = firstValueFrom(make()).then(
      () => null,
      (error: unknown) => error
    );
    const req = backend.expectOne(url); // exactly one attempt: no retry
    req.flush({ message: 'boom' }, { status: 500, statusText: 'Server Error' });
    const error = (await caught) as HttpErrorResponse;
    return {
      observed: logSpy.mock.calls.length > 0,
      logged: JSON.stringify(logSpy.mock.calls),
      request: req.request,
      error
    };
  }

  beforeEach(() => {
    setup();
    logSpy = jest.spyOn(console, 'debug').mockImplementation(() => undefined);
    (globalThis as any).__swallowVerbose = true; // force swallow() to log, so "observed" is visible
  });

  afterEach(() => {
    backend.verify(); // no request left over and none retried
    logSpy.mockRestore();
    delete (globalThis as any).__swallowVerbose;
  });

  describe('both backends, correctly tagged', () => {
    it('observes a node-tagged request to the Node backend, logging only its path below the base', async () => {
      const url = NODE + '/quizzes/di/check?token=secret';
      const r = await failing(url, () =>
        http.get(url, { context: apiContext('node') })
      );
      expect(r.observed).toBe(true);
      expect(r.logged).toContain('/quizzes/di/check');
      expect(r.logged).not.toContain('secret');
      expect(r.error).toBeInstanceOf(HttpErrorResponse);
      expect(r.error.status).toBe(500);
      expect(r.error.error).toEqual({ message: 'boom' });
    });

    it('observes a spring-tagged request to the Spring backend', async () => {
      const url = SPRING + '/interview-sessions/is_1';
      const r = await failing(url, () =>
        http.get(url, { context: apiContext('spring') })
      );
      expect(r.observed).toBe(true);
      expect(r.logged).toContain('/interview-sessions/is_1');
      expect(r.error.status).toBe(500);
    });
  });

  describe('a tag that disagrees with the URL is ignored (not observed, never blocked or changed)', () => {
    it('spring tag on a Node URL', async () => {
      const url = NODE + '/quizzes';
      const r = await failing(url, () =>
        http.get(url, { context: apiContext('spring') })
      );
      expect(r.observed).toBe(false);
      expect(r.request.url).toBe(url);
      expect(r.request.context.get(API_TARGET)).toBe('spring'); // the request was passed on exactly as it was
      expect(r.error.status).toBe(500);
      expect(r.error.error).toEqual({ message: 'boom' });
    });

    it('node tag on a Spring URL', async () => {
      const url = SPRING + '/interview-sessions/is_1';
      const r = await failing(url, () =>
        http.get(url, { context: apiContext('node') })
      );
      expect(r.observed).toBe(false);
      expect(r.error.status).toBe(500);
    });

    it('a tag on an unrelated destination', async () => {
      const url = 'https://cdn.example.com/some-asset.json';
      const r = await failing(url, () =>
        http.get(url, { context: apiContext('node') })
      );
      expect(r.observed).toBe(false);
      expect(r.error.status).toBe(500);
    });
  });

  describe('deceptive URLs are not observed, tagged or untagged, and still go out untouched', () => {
    const deceptive: readonly string[] = [
      'http://api.test.evil.example/api/quizzes', // host that starts with the real host
      'http://api.test@evil.example/api/quizzes', // user-info that looks like the host
      'http://api.test:8080/api/quizzes', // another port
      'http://api.test/api-evil/quizzes', // sibling path sharing the prefix
      'http://api.test/apis', // longer segment with the same start
      'http://api.test/api/../admin', // dot-dot escape
      'https://api.test/api/quizzes' // another scheme
    ];
    for (const url of deceptive) {
      it('untagged: ' + url, async () => {
        const r = await failing(url, () => http.get(url));
        expect(r.observed).toBe(false);
        expect(r.request.url).toBe(url);
        expect(r.error.status).toBe(500);
      });
      it('tagged node: ' + url, async () => {
        const r = await failing(url, () =>
          http.get(url, { context: apiContext('node') })
        );
        expect(r.observed).toBe(false);
        expect(r.request.url).toBe(url);
        expect(r.error.status).toBe(500);
      });
    }
  });

  describe('untagged requests keep a safe URL-based fallback', () => {
    it('observes an untagged request to the Node backend', async () => {
      const url = NODE + '/quizzes';
      const r = await failing(url, () => http.get(url));
      expect(r.observed).toBe(true);
      expect(r.logged).toContain('/quizzes');
    });

    it('observes an untagged request to the Spring backend', async () => {
      const url = SPRING + '/health';
      const r = await failing(url, () => http.get(url));
      expect(r.observed).toBe(true);
      expect(r.logged).toContain('/health');
    });

    it('does not observe an untagged request to an unrelated destination', async () => {
      const url = 'https://cdn.example.com/some-asset.json';
      const r = await failing(url, () => http.get(url));
      expect(r.observed).toBe(false);
    });
  });

  describe('a backend that is not configured in this build (empty base URL)', () => {
    it('a tagged request is not observed, and an empty base never matches every URL', async () => {
      setup({ node: '', spring: SPRING });
      const url = NODE + '/quizzes';
      const tagged = await failing(url, () =>
        http.get(url, { context: apiContext('node') })
      );
      expect(tagged.observed).toBe(false);
      const untagged = await failing(url, () => http.get(url));
      expect(untagged.observed).toBe(false);
      const other = await failing('https://cdn.example.com/x', () =>
        http.get('https://cdn.example.com/x')
      );
      expect(other.observed).toBe(false);
      const spring = await failing(SPRING + '/health', () =>
        http.get(SPRING + '/health', { context: apiContext('spring') })
      );
      expect(spring.observed).toBe(true); // the configured backend is unaffected
    });

    it('an unset Spring base: a spring-tagged request is not observed', async () => {
      setup({ node: NODE, spring: '' });
      const url = SPRING + '/health';
      const r = await failing(url, () =>
        http.get(url, { context: apiContext('spring') })
      );
      expect(r.observed).toBe(false);
      expect(r.error.status).toBe(500);
    });
  });

  describe('the request itself and its failure are never modified', () => {
    it('keeps the headers, idempotency key, body and method, logs none of them, and propagates the same error', async () => {
      const url = SPRING + '/interview-sessions';
      const body = { difficulty: 'beginner', secretField: 'do-not-log' };
      const r = await failing(url, () =>
        http.post(url, body, {
          context: apiContext('spring'),
          headers: { 'Idempotency-Key': 'key-123', Authorization: 'Bearer abc' }
        })
      );
      expect(r.observed).toBe(true);
      expect(r.request.method).toBe('POST');
      expect(r.request.body).toEqual(body);
      expect(r.request.headers.get('Idempotency-Key')).toBe('key-123');
      expect(r.request.headers.get('Authorization')).toBe('Bearer abc');
      expect(r.logged).not.toContain('key-123');
      expect(r.logged).not.toContain('Bearer');
      expect(r.logged).not.toContain('do-not-log');
      expect(r.error).toBeInstanceOf(HttpErrorResponse);
      expect(r.error.status).toBe(500);
    });

    it('a successful response to a tagged request passes through unchanged', async () => {
      const url = NODE + '/quizzes';
      const promise = firstValueFrom(
        http.get(url, { context: apiContext('node') })
      );
      backend.expectOne(url).flush({ quizzes: ['x'] });
      expect(await promise).toEqual({ quizzes: ['x'] });
    });
  });
});

describe('apiErrorInterceptor: the response request ID (T7)', () => {
  const NODE = 'http://api.test/api';
  const SPRING = 'http://interview-api.test/api';
  const ID = '3f2b8c1e-4d5a-4b6c-8d7e-9f0a1b2c3d4e';

  let http: HttpClient;
  let backend: HttpTestingController;
  let logSpy: jest.SpyInstance;

  beforeEach(() => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([apiErrorInterceptor])),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: NODE },
        { provide: INTERVIEW_API_BASE_URL, useValue: SPRING }
      ]
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
    logSpy = jest.spyOn(console, 'debug').mockImplementation(() => undefined);
    (globalThis as any).__swallowVerbose = true;
  });

  afterEach(() => {
    backend.verify();
    logSpy.mockRestore();
    delete (globalThis as any).__swallowVerbose;
  });

  async function fail(url: string, headers: Record<string, string>) {
    logSpy.mockClear();
    const caught = firstValueFrom(http.get(url)).then(
      () => null,
      (e: unknown) => e as HttpErrorResponse
    );
    const req = backend.expectOne(url);
    req.flush(
      { message: 'boom' },
      { status: 500, statusText: 'Server Error', headers }
    );
    const error = (await caught) as HttpErrorResponse;
    return {
      error,
      request: req.request,
      logged: JSON.stringify(logSpy.mock.calls)
    };
  }

  it('puts a valid response request ID next to the failure in the dev log', async () => {
    const r = await fail(NODE + '/quizzes', { 'X-Request-Id': ID });
    expect(r.logged).toContain(ID);
    expect(r.logged).toContain('requestId');
    expect(r.error.status).toBe(500);
    expect(r.error.error).toEqual({ message: 'boom' });
  });

  it('reads it from either backend', async () => {
    const r = await fail(SPRING + '/interview-sessions/is_1', {
      'X-Request-Id': ID
    });
    expect(r.logged).toContain(ID);
  });

  it('a missing header is harmless: the failure is still logged and propagated, without a requestId', async () => {
    const r = await fail(NODE + '/quizzes', {});
    expect(logSpy).toHaveBeenCalled();
    expect(r.logged).not.toContain('requestId');
    expect(r.error).toBeInstanceOf(HttpErrorResponse);
    expect(r.error.status).toBe(500);
  });

  it('ignores a value that is not UUID-shaped (nothing arbitrary reaches the log)', async () => {
    for (const bad of [
      'not-a-uuid',
      'x'.repeat(300),
      ID + '-extra',
      ID.slice(0, 30)
    ]) {
      const r = await fail(NODE + '/quizzes', { 'X-Request-Id': bad });
      expect(r.logged).not.toContain('requestId');
      expect(r.logged).not.toContain('not-a-uuid');
      expect(r.error.status).toBe(500);
    }
  });

  it('sends no request ID of its own: the outgoing request carries no X-Request-Id header', async () => {
    const r = await fail(NODE + '/quizzes', { 'X-Request-Id': ID });
    expect(r.request.headers.has('X-Request-Id')).toBe(false);
  });
});
