import { EventEmitter } from 'node:events';
import express from 'express';
import request from 'supertest';
import type { Express } from 'express';

import { createApp } from '../src/app';
import { loadConfig } from '../src/config';
import { fromPool, type DatabaseHandle } from '../src/db/database';
import { migrate } from '../src/db/migrate';
import { createSessionRepository } from '../src/interview/session.repository';
import { InterviewSessionService } from '../src/interview/session.service';
import { seededRandomSource } from '../src/interview/assessment.random';
import { createQuizRepositoryFromDatabase } from '../src/quiz/quiz.repository';
import { ApiError } from '../src/shared/errors';
import { accessLog } from '../src/shared/access-log';
import { createErrorHandler } from '../src/shared/error-handler';
import { logger } from '../src/shared/logger';
import { sanitizeLogText } from '../src/shared/log-sanitize';
import { getRequestId, requestContext, runWithRequestId } from '../src/shared/request-context';
import { createTestPool } from './helpers/pg-mem-pool';

/**
 * T7: server-generated request IDs and structured logs. Everything here runs through the REAL middleware, error handler and CORS
 * configuration (the same way cors-preflight.test.ts does), so a regression fails the way production would.
 */

const ORIGIN = 'http://localhost:4200';
const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

let lines: string[];
const spies: jest.SpyInstance[] = [];

function captureLogs(): void {
  lines = [];
  for (const method of ['log', 'warn', 'error'] as const) {
    spies.push(jest.spyOn(console, method).mockImplementation(((...args: unknown[]) => void lines.push(String(args[0]))) as never));
  }
}
afterEach(() => {
  while (spies.length) spies.pop()!.mockRestore();
});

type Rec = Record<string, unknown>;
const records = (): Rec[] =>
  lines.flatMap((line) => {
    try {
      return [JSON.parse(line) as Rec];
    } catch {
      return [];
    }
  });
const accessRecords = (): Rec[] => records().filter((r) => r['message'] === 'request completed');

describe('request IDs and the access log, through the real app', () => {
  let handle: DatabaseHandle;
  let app: Express;

  beforeEach(async () => {
    handle = fromPool(createTestPool().pool, 'pg-mem');
    await migrate(handle, { now: () => 1 });
    await handle.query(
      `INSERT INTO quizzes (quiz_id, milestone, summary, image, difficulty, facts_json, display_order)
       VALUES ('rxjs','RxJS','s','i','beginner','[]',0)`
    );
    const inserted = await handle.query<{ id: string }>(
      `INSERT INTO questions (quiz_pk, question_text, question_type, explanation, display_order)
       VALUES (1,'Q?','single','e',0) RETURNING id`
    );
    const questionPk = Number(inserted.rows[0]!['id']);
    await handle.query(
      `INSERT INTO options (question_pk, option_text, display_order, is_correct)
       VALUES ($1,'A',0,1), ($1,'B',1,0)`,
      [questionPk]
    );
    const quizRepository = await createQuizRepositoryFromDatabase(handle);
    const sessionRepository = createSessionRepository(handle);
    app = createApp(loadConfig({ NODE_ENV: 'test', ALLOWED_ORIGINS: ORIGIN } as NodeJS.ProcessEnv), {
      quizRepository,
      sessionRepository,
      interviewSessionService: new InterviewSessionService({
        quizRepository, sessionRepository, now: () => 1, random: seededRandomSource(3)
      }),
      now: () => 1
    });
    captureLogs();
  });
  afterEach(() => handle.close());

  it('every response carries a fresh UUID v4 X-Request-Id (success, 404, preflight)', async () => {
    const ok = await request(app).get('/api/quizzes');
    const missing = await request(app).get('/api/no-such-route');
    const preflight = await request(app)
      .options('/api/quizzes/rxjs/check')
      .set('Origin', ORIGIN)
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'content-type');
    const ids = [ok, missing, preflight].map((r) => String(r.headers['x-request-id']));
    for (const id of ids) expect(id).toMatch(UUID_V4);
    expect(new Set(ids).size).toBe(3);
    expect(ok.status).toBe(200);
    expect(missing.status).toBe(404);
  });

  it('ignores an X-Request-Id sent by the client (no spoofing, no log injection)', async () => {
    const forged = 'attacker-chosen-id';
    const res = await request(app).get('/api/quizzes').set('X-Request-Id', forged);
    expect(String(res.headers['x-request-id'])).toMatch(UUID_V4);
    expect(lines.join('\n')).not.toContain('attacker-chosen-id');
  });

  it('logs one structured line per request with timestamp, level, requestId, method, route, status and durationMs', async () => {
    const res = await request(app).get('/api/quizzes');
    const rec = accessRecords().find((r) => r['requestId'] === res.headers['x-request-id']);
    expect(rec).toBeDefined();
    expect(Object.keys(rec!)).toEqual(['timestamp', 'level', 'message', 'requestId', 'method', 'route', 'status', 'durationMs']);
    expect(new Date(String(rec!['timestamp'])).toISOString()).toBe(rec!['timestamp']);
    expect(rec).toMatchObject({ level: 'INFO', method: 'GET', route: '/api/quizzes', status: 200 });
    expect(typeof rec!['durationMs']).toBe('number');
    expect(rec!['durationMs'] as number).toBeGreaterThanOrEqual(0);
  });

  it('uses warn for a 4xx, and logs the route TEMPLATE for a request with ids in its path', async () => {
    const res = await request(app).get('/api/interview-sessions/is_SESSIONIDSECRET123');
    expect(res.status).toBeGreaterThanOrEqual(400);
    const rec = accessRecords().find((r) => r['requestId'] === res.headers['x-request-id'])!;
    expect(rec['route']).toBe('/api/interview-sessions/:sessionId');
    expect(rec['level']).toBe('WARN');
    expect(lines.join('\n')).not.toContain('SESSIONIDSECRET123');
  });

  it('an unmatched route is logged as UNMATCHED, never as the raw URL', async () => {
    const res = await request(app).get('/api/who/knows/42?x=1');
    const rec = accessRecords().find((r) => r['requestId'] === res.headers['x-request-id'])!;
    expect(rec['route']).toBe('UNMATCHED');
    expect(lines.join('\n')).not.toContain('who/knows');
  });

  it('never logs a query string, body, credential, receipt or token', async () => {
    await request(app)
      .post('/api/quizzes/rxjs/check?token=SECRETQUERY')
      .set('Authorization', 'Bearer SECRETBEARER')
      .set('X-Attempt-Receipt', 'SECRETATTEMPTRECEIPT')
      .set('X-Question-Receipt', 'SECRETQUESTIONRECEIPT')
      .send({ questionText: 'SECRETBODY', selectedOptionTexts: ['SECRETOPTION'] });
    const text = lines.join('\n');
    for (const secret of ['SECRETQUERY', 'SECRETBEARER', 'SECRETATTEMPTRECEIPT', 'SECRETQUESTIONRECEIPT', 'SECRETBODY', 'SECRETOPTION', 'token=']) {
      expect(text).not.toContain(secret);
    }
    expect(accessRecords().length).toBeGreaterThan(0);
  });

  it('a successful health check is not logged', async () => {
    await request(app).get('/api/health');
    expect(accessRecords().filter((r) => r['route'] === '/api/health')).toEqual([]);
  });

  describe('CORS: the ID is exposed, nothing else about the policy changes', () => {
    it('exposes X-Request-Id to an allowed origin', async () => {
      const res = await request(app).get('/api/quizzes').set('Origin', ORIGIN);
      expect(res.headers['access-control-allow-origin']).toBe(ORIGIN);
      expect(String(res.headers['access-control-expose-headers']).toLowerCase()).toContain('x-request-id');
    });

    it('grants nothing (no allow-origin, no expose) to a disallowed origin, but the response still has its ID', async () => {
      const res = await request(app).get('/api/quizzes').set('Origin', 'http://evil.test');
      expect(res.headers['access-control-allow-origin']).toBeUndefined();
      expect(res.headers['access-control-expose-headers']).toBeUndefined();
      expect(String(res.headers['x-request-id'])).toMatch(UUID_V4);
    });

    it('does not add X-Request-Id to the allowed REQUEST headers (the client sends none, so no new preflight)', async () => {
      const res = await request(app)
        .options('/api/quizzes/rxjs/check')
        .set('Origin', ORIGIN)
        .set('Access-Control-Request-Method', 'POST')
        .set('Access-Control-Request-Headers', 'content-type');
      expect(String(res.headers['access-control-allow-headers'])).toBe(
        'Content-Type,Authorization,X-Attempt-Receipt,X-Question-Receipt,X-Finalization-Proof,X-Attempt-Finalization'
      );
      expect(String(res.headers['access-control-allow-origin'])).toBe(ORIGIN);
    });
  });

  it('keeps the security headers and the existing response bodies and statuses', async () => {
    const missing = await request(app).get('/api/no-such-route');
    expect(missing.status).toBe(404);
    expect(missing.body).toEqual(new ApiError('NOT_FOUND', 'Resource not found').toBody());
    expect(missing.headers['x-content-type-options']).toBe('nosniff');
    expect(missing.headers['cache-control']).toBe('no-store');
    expect(missing.headers['referrer-policy']).toBe('no-referrer');
  });
});

describe('request context: concurrency, cleanup and the unexpected-error path', () => {
  function miniApp(isProduction = true): Express {
    const mini = express();
    mini.use(requestContext);
    mini.use(accessLog);
    mini.get('/slow/:n', async (req, res) => {
      const n = Number(req.params['n']);
      await new Promise((r) => setTimeout(r, (n * 7) % 23)); // out-of-order completion
      await Promise.resolve();
      logger.info('inside handler', { n }); // the logger reads the ID from the AsyncLocalStorage store
      res.json({ n, seen: getRequestId() });
    });
    mini.get('/boom', () => {
      throw new Error(
        "duplicate key value; Key (email)=(victim@example.com) already exists; token abcdefghijklmnopqrstuvwxyz0123456789; /x?sig=SECRETSIG; 'literal-secret'"
      );
    });
    mini.use(createErrorHandler({ isProduction }));
    return mini;
  }

  beforeEach(captureLogs);

  it('isolates 40 concurrent requests: each request sees only its own ID across awaits, and every ID is unique', async () => {
    const app = miniApp();
    const responses = await Promise.all(Array.from({ length: 40 }, (_, n) => request(app).get(`/slow/${n}`)));
    const ids = responses.map((r) => String(r.headers['x-request-id']));
    expect(new Set(ids).size).toBe(40);
    responses.forEach((res, n) => {
      expect(res.body.n).toBe(n);
      expect(res.body.seen).toBe(res.headers['x-request-id']); // the handler saw ITS id after its awaits
      const inside = records().find((r) => r['message'] === 'inside handler' && r['n'] === n);
      expect(inside!['requestId']).toBe(res.headers['x-request-id']);
      const access = accessRecords().find((r) => r['requestId'] === res.headers['x-request-id']);
      expect(access).toMatchObject({ method: 'GET', route: '/slow/:n', status: 200 });
    });
  });

  it('leaves no request ID behind once a request is done', async () => {
    await request(miniApp()).get('/slow/1');
    expect(getRequestId()).toBeUndefined();
    expect(runWithRequestId('abc', () => getRequestId())).toBe('abc');
    expect(getRequestId()).toBeUndefined();
    logger.info('outside a request');
    expect(records().find((r) => r['message'] === 'outside a request')).not.toHaveProperty('requestId');
  });

  it('an unexpected error: generic 500 body, the ID in the header, ONE sanitized structured error line with the same ID', async () => {
    const res = await request(miniApp(true)).get('/boom');
    expect(res.status).toBe(500);
    expect(res.body).toEqual(new ApiError('INTERNAL', 'Internal server error').toBody());
    const id = String(res.headers['x-request-id']);
    expect(id).toMatch(UUID_V4);

    const errorLine = records().find((r) => r['message'] === 'unexpected error')!;
    expect(errorLine).toMatchObject({ level: 'ERROR', requestId: id, method: 'GET', route: '/boom', errorType: 'Error' });
    expect(errorLine).not.toHaveProperty('stack'); // no stack in production
    const text = lines.join('\n');
    for (const leaked of ['victim@example.com', 'abcdefghijklmnopqrstuvwxyz0123456789', 'SECRETSIG', 'literal-secret']) {
      expect(text).not.toContain(leaked);
    }
    expect(accessRecords().find((r) => r['requestId'] === id)).toMatchObject({ level: 'ERROR', status: 500 });
  });

  it('includes the stack of an unexpected error only outside production', async () => {
    await request(miniApp(false)).get('/boom');
    expect(records().find((r) => r['message'] === 'unexpected error')).toHaveProperty('stack');
  });
});

describe('access log: the health-check rule (unit)', () => {
  beforeEach(captureLogs);

  function respond(route: string, status: number): void {
    const res = Object.assign(new EventEmitter(), { statusCode: status, locals: { requestId: 'rid-1' } });
    const req = { method: 'GET', baseUrl: '/api', route: { path: route } };
    accessLog(req as never, res as never, () => undefined);
    res.emit('finish');
  }

  it('skips a successful health check', () => {
    respond('/health', 200);
    expect(accessRecords()).toEqual([]);
  });

  it('keeps the error logging for a failed health check', () => {
    respond('/health', 503);
    expect(accessRecords()).toHaveLength(1);
    expect(accessRecords()[0]).toMatchObject({ level: 'ERROR', route: '/api/health', status: 503, requestId: 'rid-1' });
  });

  it('logs every other route', () => {
    respond('/quizzes', 200);
    expect(accessRecords()[0]).toMatchObject({ level: 'INFO', route: '/api/quizzes', status: 200 });
  });
});

describe('sanitizeLogText', () => {
  it.each([
    ['an email address', 'failed for a.b+c@example.co.uk now', 'a.b+c@example.co.uk'],
    ['a Postgres key detail', 'Key (email)=(someone@x.test) already exists', 'someone@x.test'],
    ['a quoted SQL value', "invalid input value 'top-secret-value' for column", 'top-secret-value'],
    ['a URL query string', 'GET https://h.test/p?sig=abc123&x=1 failed', 'sig=abc123'],
    ['a long token', 'bad token QWxhZGRpbjpvcGVuIHNlc2FtZTEyMzQ1Njc4OQ== rejected', 'QWxhZGRpbjpvcGVuIHNlc2FtZTEyMzQ1Njc4OQ'],
    ['a session id', 'no session is_AbCdEf123456 here', 'is_AbCdEf123456'],
    ['a uuid', 'attempt 3f2b8c1e-4d5a-4b6c-8d7e-9f0a1b2c3d4e failed', '3f2b8c1e-4d5a-4b6c-8d7e-9f0a1b2c3d4e']
  ])('redacts %s', (_label, input, secret) => {
    const out = sanitizeLogText(input);
    expect(out).not.toContain(secret);
  });

  it('flattens newlines and truncates long text', () => {
    expect(sanitizeLogText('line one\nline two')).toBe('line one line two');
    expect(sanitizeLogText('word '.repeat(200)).length).toBeLessThanOrEqual(201);
  });

  it('keeps a short, harmless message readable', () => {
    expect(sanitizeLogText(new Error('connection terminated unexpectedly'))).toBe('connection terminated unexpectedly');
  });
});
