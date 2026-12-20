import request from 'supertest';
import type { Express } from 'express';
import { readFileSync } from 'node:fs';
import Ajv2020 from 'ajv/dist/2020';

import { createApp } from '../src/app';
import { loadConfig } from '../src/config';
import { type DatabaseHandle } from '../src/db/database';
import { InterviewSessionService } from '../src/interview/session.service';
import { seededRandomSource } from '../src/interview/assessment.random';
import { presetTopicsRepository } from './helpers/fixtures';
import { memoryDb } from './helpers/db';
import { loadNodeSpec, schemaValidator, type Json } from './helpers/openapi';

/**
 * T12: docs/api/node-openapi.yaml is a hand-written contract, so this test keeps it honest: it is a valid OpenAPI 3.1 document, it lists
 * exactly the routes Express registers, and real responses of the real app validate against its schemas.
 */

const spec = loadNodeSpec();
const check = schemaValidator(spec);

describe('node-openapi.yaml is a valid OpenAPI 3.1 document', () => {
  it('passes the official OpenAPI 3.1 JSON Schema', () => {
    // The schema ships with @seriousme/openapi-schema-validator (an ESM-only package, so its schema file is used directly with Ajv).
    const official = JSON.parse(
      readFileSync(require.resolve('@seriousme/openapi-schema-validator/schemas/v3.1/schema.json'), 'utf8')
    ) as object;
    const ajv = new Ajv2020({ strict: false, allErrors: true, validateFormats: false });
    const validate = ajv.compile(official);
    expect(validate(spec) ? [] : validate.errors).toEqual([]);
  });

  it('every $ref resolves to a component', () => {
    const missing: string[] = [];
    const walk = (v: unknown): void => {
      if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v === 'object') {
        for (const [k, nested] of Object.entries(v as Json)) {
          if (k === '$ref' && typeof nested === 'string') {
            const target = nested.replace(/^#\//, '').split('/').reduce<unknown>((node, key) => (node as Json | undefined)?.[key], spec);
            if (target === undefined) missing.push(nested);
          } else walk(nested);
        }
      }
    };
    walk(spec);
    expect(missing).toEqual([]);
  });
});

describe('route coverage: the spec and Express list the same routes', () => {
  let handle: DatabaseHandle;
  let app: Express;
  beforeEach(async () => {
    const ctx = await memoryDb();
    handle = ctx.handle;
    app = createApp(loadConfig({ NODE_ENV: 'test', ALLOWED_ORIGINS: 'http://localhost:4200' } as NodeJS.ProcessEnv), {
      quizRepository: presetTopicsRepository(),
      sessionRepository: ctx.repo,
      interviewSessionService: new InterviewSessionService({
        quizRepository: presetTopicsRepository(), sessionRepository: ctx.repo, now: () => 1_700_000_000_000, random: seededRandomSource(1)
      })
    });
  });
  afterEach(() => handle.close());

  /** Walks Express 4's router stack. The API routers are mounted at `/api` (see app.ts), which is also the prefix of every spec path. */
  function expressRoutes(root: Express): Set<string> {
    const out = new Set<string>();
    const mountOf = (layer: { regexp: RegExp }): string => {
      const source = layer.regexp.source;
      if (source === '^\\/?(?=\\/|$)') return '';
      return source.replace(/^\^/, '').replace(/\\\/\?\(\?=\\\/\|\$\)$/, '').replace(/\\\//g, '/');
    };
    const visit = (stack: any[], prefix: string): void => { // eslint-disable-line @typescript-eslint/no-explicit-any
      for (const layer of stack) {
        if (layer.route) {
          for (const method of Object.keys(layer.route.methods)) {
            if (method === '_all' || method === 'options' || method === 'head') continue;
            out.add(`${method.toUpperCase()} ${prefix}${layer.route.path}`.replace(/:([A-Za-z]+)/g, '{$1}'));
          }
        } else if (layer.name === 'router' && layer.handle?.stack) {
          visit(layer.handle.stack, prefix + mountOf(layer));
        }
      }
    };
    visit((root as any)._router.stack, ''); // eslint-disable-line @typescript-eslint/no-explicit-any
    return out;
  }

  it('lists every registered route, and only registered routes', () => {
    const documented = new Set<string>();
    for (const [path, item] of Object.entries<Json>(spec['paths'])) {
      for (const method of ['get', 'post', 'put', 'delete', 'patch']) if (item[method]) documented.add(`${method.toUpperCase()} ${path}`);
    }
    const registered = expressRoutes(app);
    expect([...registered].filter((r) => !documented.has(r)).sort()).toEqual([]);
    expect([...documented].filter((r) => !registered.has(r)).sort()).toEqual([]);
    expect(registered.size).toBeGreaterThanOrEqual(20);
  });

  it('serves no documentation or Swagger route', async () => {
    for (const path of ['/api-docs', '/docs', '/openapi.json', '/openapi.yaml', '/swagger', '/swagger-ui', '/api/docs', '/api/openapi.json', '/v3/api-docs']) {
      const res = await request(app).get(path);
      expect(res.status).toBe(404);
    }
  });

  describe('real responses validate against the schemas', () => {
    const expectValid = (schema: string, body: unknown): void => expect(check(schema, body)).toEqual([]);

    it('health, quizzes, quiz, questions, resources', async () => {
      expectValid('HealthResponse', (await request(app).get('/api/health').expect(200)).body);
      const list = (await request(app).get('/api/quizzes').expect(200)).body as { quizzes: { quizId: string }[] };
      expectValid('QuizzesListBody', list);
      const id = list.quizzes[0]!.quizId;
      expectValid('QuizMetadataDto', (await request(app).get(`/api/quizzes/${id}`).expect(200)).body);
      expectValid('TopicQuizQuestionsDto', (await request(app).get(`/api/quizzes/${id}/questions`).expect(200)).body);
      expectValid('QuizResourcesBody', (await request(app).get(`/api/quizzes/${id}/resources`).expect(200)).body);
      expectValid('ApiError', (await request(app).get('/api/quizzes/no-such-quiz').expect(404)).body);
    });

    it('the Topic Quiz attempt flow: attempt, question start, check, finalize, review', async () => {
      const id = ((await request(app).get('/api/quizzes')).body as { quizzes: { quizId: string }[] }).quizzes[0]!.quizId;
      const attempt = (await request(app).post(`/api/quizzes/${id}/attempts`).expect(201)).body as { attemptReceipt: string };
      expectValid('AttemptIssuedDto', attempt);
      const questions = (await request(app).get(`/api/quizzes/${id}/questions`)).body as {
        questions: { questionText: string; options: { text: string }[] }[];
      };
      const q = questions.questions[0]!;
      const started = (
        await request(app).post(`/api/quizzes/${id}/questions/start`).set('X-Attempt-Receipt', attempt.attemptReceipt).send({ questionText: q.questionText }).expect(201)
      ).body as { questionReceipt: string };
      expectValid('QuestionStartedDto', started);
      // Try the options one at a time until a check resolves (only a resolved or expired outcome carries a finalization proof).
      let proof = '';
      for (const option of q.options) {
        const outcome = await request(app)
          .post(`/api/quizzes/${id}/check`)
          .set('X-Question-Receipt', started.questionReceipt)
          .send({ questionText: q.questionText, selectedOptionTexts: [option.text] })
          .expect(200);
        expectValid('CheckOutcome', outcome.body);
        if (typeof (outcome.body as Json)['finalizationProof'] === 'string') {
          proof = (outcome.body as Json)['finalizationProof'] as string;
          break;
        }
      }
      expect(proof).not.toBe('');
      const finalized = (await request(app).post(`/api/quizzes/${id}/attempts/finalize`).set('X-Attempt-Receipt', attempt.attemptReceipt).set('X-Finalization-Proof', proof).expect(201)).body as {
        finalizationReceipt: string;
      };
      expectValid('AttemptFinalizedDto', finalized);
      const review = await request(app)
        .post(`/api/quizzes/${id}/review`)
        .set('X-Attempt-Receipt', attempt.attemptReceipt)
        .set('X-Attempt-Finalization', finalized.finalizationReceipt)
        .expect(200);
      expectValid('TopicQuizReview', review.body);
    });

    it('the Interview flow: create, resume, answer, flag, submit, result', async () => {
      const create = await request(app)
        .post('/api/interview-sessions')
        .send({ mode: 'custom', difficulty: 'mixed', topicIds: ['typescript', 'templates'], questionCount: 10 })
        .expect(201);
      const session = create.body as { sessionId: string; sessionToken: string; questions: { questionId: string; options: { optionId: number }[] }[] };
      expectValid('ActiveInterviewSessionDto', session);
      expect(typeof session.sessionToken).toBe('string');
      const auth = { Authorization: `Bearer ${session.sessionToken}` };
      const base = `/api/interview-sessions/${session.sessionId}`;
      const resumed = (await request(app).get(base).set(auth).expect(200)).body as Json;
      expectValid('ActiveInterviewSessionDto', resumed);
      expect(resumed['sessionToken']).toBeUndefined();
      const q = session.questions[0]!;
      expectValid('AnswerSaveResponseDto', (await request(app).put(`${base}/answers/${encodeURIComponent(q.questionId)}`).set(auth).send({ selectedOptionIds: [q.options[0]!.optionId] }).expect(200)).body);
      expectValid('FlagResponseDto', (await request(app).put(`${base}/review/${encodeURIComponent(q.questionId)}`).set(auth).send({ flagged: true }).expect(200)).body);
      expectValid('InterviewResultDto', (await request(app).post(`${base}/submit`).set(auth).expect(200)).body);
      expectValid('InterviewResultDto', (await request(app).get(`${base}/result`).set(auth).expect(200)).body);
    });
  });
});
