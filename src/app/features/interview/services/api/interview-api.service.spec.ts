import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';

import { of } from 'rxjs';

import { signal } from '@angular/core';
import { API_TARGET } from '@core/http/api-target';
import { InterviewApiService } from './interview-api.service';
import { InterviewApiError } from './interview-api.errors';
import { TopicQuizMetadataService } from '@core/api/topic-quiz-metadata.service';
import { INTERVIEW_API_BASE_URL } from '@core/tokens/api-base-url.token';
import type {
  ActiveInterviewSessionDto,
  InterviewResultDto
} from '@shared/models/api/interview-api.dto';

// A Spring origin, deliberately distinct from Node's own test base — proves
// session-lifecycle calls resolve INTERVIEW_API_BASE_URL and never Node's.
const BASE = 'http://localhost:8080/api';
const TOKEN = 'a'.repeat(43);
const SESSION = 'is_abc123';

let api: InterviewApiService;
let http: HttpTestingController;
let topicQuizMetadataLoad: jest.Mock;

beforeEach(() => {
  TestBed.resetTestingModule();
  topicQuizMetadataLoad = jest.fn(() => of([]));
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: INTERVIEW_API_BASE_URL, useValue: BASE },
      {
        provide: TopicQuizMetadataService,
        useValue: { load: topicQuizMetadataLoad }
      },
      InterviewApiService
    ]
  });
  api = TestBed.inject(InterviewApiService);
  http = TestBed.inject(HttpTestingController);
});
afterEach(() => http.verify());

function activeDto(
  overrides: Partial<ActiveInterviewSessionDto> = {}
): ActiveInterviewSessionDto {
  return {
    sessionId: SESSION,
    sessionToken: TOKEN,
    status: 'active',
    createdAt: '2026-08-02T10:00:00.000Z',
    expiresAt: '2026-08-02T10:15:00.000Z',
    durationSeconds: 900,
    remainingSeconds: 900,
    config: {
      mode: 'custom',
      difficulty: 'mixed',
      topicIds: ['rxjs'],
      questionCount: 2
    },
    questions: [
      {
        questionId: 'rxjs:q:0',
        sourceQuizId: 'rxjs',
        questionText: 'Which answer is correct?',
        type: 'single',
        options: [
          { optionId: 101, text: 'A' },
          { optionId: 102, text: 'B' }
        ],
        flagged: false
      },
      {
        questionId: 'rxjs:q:1',
        sourceQuizId: 'rxjs',
        questionText: 'Pick two',
        type: 'multiple',
        options: [
          { optionId: 201, text: 'C' },
          { optionId: 202, text: 'D' },
          { optionId: 203, text: 'E' }
        ],
        flagged: false
      }
    ],
    answers: [],
    ...overrides
  };
}

describe('getQuizMetadata delegates to TopicQuizMetadataService', () => {
  it('returns the adapted entries, and issues NO request against the Spring base', () => {
    topicQuizMetadataLoad.mockReturnValue(
      of([
        {
          quizId: 'rxjs',
          milestone: 'RxJS',
          difficulty: 'intermediate',
          questionCount: 12
        },
        { quizId: 'signals' } // only quizId — every other field is optional upstream
      ])
    );

    let result: readonly { quizId: string }[] = [];
    api.getQuizMetadata().subscribe((quizzes) => {
      result = quizzes;
    });

    expect(topicQuizMetadataLoad).toHaveBeenCalledTimes(1);
    expect(result).toEqual([
      {
        quizId: 'rxjs',
        milestone: 'RxJS',
        summary: '',
        image: '',
        difficulty: 'intermediate',
        facts: undefined,
        questionCount: 12
      },
      {
        quizId: 'signals',
        milestone: '',
        summary: '',
        image: '',
        difficulty: '',
        facts: undefined,
        questionCount: 0
      }
    ]);
    // The one HttpTestingController instance is shared by the whole module —
    // no /quizzes (or any other) request was ever issued against BASE.
    http.expectNone(() => true);
  });

  it('never resolves INTERVIEW_API_BASE_URL for metadata — delegation is total', () => {
    api.getQuizMetadata().subscribe();
    expect(topicQuizMetadataLoad).toHaveBeenCalledTimes(1);
    http.expectNone(`${BASE}/quizzes`);
  });
});

describe('createSession', () => {
  it('POSTs a PRESET request with only the preset id', () => {
    api.createSession({ mode: 'preset', presetId: 'junior' }).subscribe();

    const req = http.expectOne(`${BASE}/interview-sessions`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ mode: 'preset', presetId: 'junior' });
    // No topics, count, duration or quotas — the preset owns those.
    expect(Object.keys(req.request.body as object).sort()).toEqual([
      'mode',
      'presetId'
    ]);
    req.flush(activeDto());
  });

  it('POSTs a CUSTOM request with only the permitted fields', () => {
    api
      .createSession({
        mode: 'custom',
        difficulty: 'mixed',
        topicIds: ['rxjs', 'signals'],
        questionCount: 10
      })
      .subscribe();

    const req = http.expectOne(`${BASE}/interview-sessions`);
    expect(Object.keys(req.request.body as object).sort()).toEqual([
      'difficulty',
      'mode',
      'questionCount',
      'topicIds'
    ]);
    // Duration is derived server-side and must never be sent.
    expect(JSON.stringify(req.request.body)).not.toContain('duration');
    req.flush(activeDto());
  });

  it('does NOT attach an Authorization header — there is no token yet', () => {
    api.createSession({ mode: 'preset', presetId: 'junior' }).subscribe();
    const req = http.expectOne(`${BASE}/interview-sessions`);
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush(activeDto());
  });

  it('returns the session and the token separately', (done) => {
    api
      .createSession({ mode: 'preset', presetId: 'junior' })
      .subscribe((created) => {
        expect(created.sessionToken).toBe(TOKEN);
        expect(created.session.sessionId).toBe(SESSION);
        expect(created.session.questions).toHaveLength(2);
        done();
      });
    http.expectOne(`${BASE}/interview-sessions`).flush(activeDto());
  });

  it('attaches the Idempotency-Key header when a key is supplied', () => {
    api
      .createSession({ mode: 'preset', presetId: 'junior' }, 'idem-key-123')
      .subscribe();
    const req = http.expectOne(`${BASE}/interview-sessions`);
    expect(req.request.headers.get('Idempotency-Key')).toBe('idem-key-123');
    req.flush(activeDto());
  });

  it('sends NO Idempotency-Key header when none is supplied', () => {
    api.createSession({ mode: 'preset', presetId: 'junior' }).subscribe();
    const req = http.expectOne(`${BASE}/interview-sessions`);
    expect(req.request.headers.has('Idempotency-Key')).toBe(false);
    req.flush(activeDto());
  });

  it('fails when the response omits a token', (done) => {
    const { sessionToken, ...withoutToken } = activeDto();
    void sessionToken;
    api.createSession({ mode: 'preset', presetId: 'junior' }).subscribe({
      error: (err: InterviewApiError) => {
        expect(err).toBeInstanceOf(InterviewApiError);
        done();
      }
    });
    http.expectOne(`${BASE}/interview-sessions`).flush(withoutToken);
  });
});

describe('warmUp', () => {
  it('sends a plain GET to /health on the Spring base URL, with no credentials or body', () => {
    api.warmUp().subscribe();
    const req = http.expectOne(`${BASE}/health`);
    expect(req.request.method).toBe('GET');
    expect(req.request.headers.has('Authorization')).toBe(false);
    expect(req.request.headers.has('Idempotency-Key')).toBe(false);
    expect(req.request.body).toBeNull();
    req.flush({ status: 'UP' });
  });

  it('never errors — a failed request resolves silently to undefined', (done) => {
    api.warmUp().subscribe({
      next: (value) => {
        expect(value).toBeUndefined();
        done();
      },
      error: () => done(new Error('warmUp() must never error'))
    });
    http
      .expectOne(`${BASE}/health`)
      .flush('down', { status: 503, statusText: 'Service Unavailable' });
  });

  it('resolves silently to undefined when Interview API is not configured — no request at all', (done) => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: INTERVIEW_API_BASE_URL, useValue: '' },
        {
          provide: TopicQuizMetadataService,
          useValue: { load: jest.fn(() => of([])) }
        },
        InterviewApiService
      ]
    });
    const unconfiguredApi = TestBed.inject(InterviewApiService);
    const unconfiguredHttp = TestBed.inject(HttpTestingController);

    unconfiguredApi.warmUp().subscribe((value) => {
      expect(value).toBeUndefined();
      unconfiguredHttp.expectNone(() => true);
      done();
    });
  });
});

describe('session-scoped calls attach the bearer token', () => {
  it('resume', () => {
    api.resumeSession(SESSION, TOKEN).subscribe();
    const req = http.expectOne(`${BASE}/interview-sessions/${SESSION}`);
    expect(req.request.method).toBe('GET');
    expect(req.request.headers.get('Authorization')).toBe(`Bearer ${TOKEN}`);
    req.flush(activeDto({ sessionToken: undefined }));
  });

  it('saveAnswer', () => {
    api.saveAnswer(SESSION, TOKEN, 'rxjs:q:1', [203, 201]).subscribe();
    const req = http.expectOne(
      `${BASE}/interview-sessions/${SESSION}/answers/rxjs%3Aq%3A1`
    );
    expect(req.request.method).toBe('PUT');
    expect(req.request.headers.get('Authorization')).toBe(`Bearer ${TOKEN}`);
    expect(req.request.body).toEqual({ selectedOptionIds: [203, 201] });
    req.flush({
      saved: true,
      questionId: 'rxjs:q:1',
      selectedOptionIds: [201, 203],
      answeredCount: 1,
      questionCount: 2
    });
  });

  it('submit sends an EMPTY body', () => {
    api.submitSession(SESSION, TOKEN).subscribe();
    const req = http.expectOne(`${BASE}/interview-sessions/${SESSION}/submit`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({});
    expect(req.request.headers.get('Authorization')).toBe(`Bearer ${TOKEN}`);
    req.flush(resultDto());
  });

  it('getResult', () => {
    api.getResult(SESSION, TOKEN).subscribe();
    const req = http.expectOne(`${BASE}/interview-sessions/${SESSION}/result`);
    expect(req.request.headers.get('Authorization')).toBe(`Bearer ${TOKEN}`);
    req.flush(resultDto());
  });
});

describe('resultResource (the reactive getResult)', () => {
  const RESULT_URL = `${BASE}/interview-sessions/${SESSION}/result`;
  type Ref = { sessionId: string; token: string } | undefined;

  function create(initial: Ref) {
    const ref = signal<Ref>(initial);
    const resource = TestBed.runInInjectionContext(() => api.resultResource(() => ref()));
    TestBed.tick();
    return { ref, resource };
  }
  const settle = async () => {
    await TestBed.inject(ApplicationRef).whenStable();
    TestBed.tick();
  };

  it('GETs the result with the bearer header and the spring tag, and maps it like getResult', async () => {
    const { resource } = create({ sessionId: SESSION, token: TOKEN });
    const req = http.expectOne(RESULT_URL);
    expect(req.request.method).toBe('GET');
    expect(req.request.headers.get('Authorization')).toBe(`Bearer ${TOKEN}`);
    expect(req.request.context.get(API_TARGET)).toBe('spring');
    req.flush(resultDto());
    await settle();
    expect(resource.status()).toBe('resolved');
    expect(resource.value()?.sessionId).toBe(SESSION);
    expect(resource.value()?.review.length).toBe(2);
  });

  it('encodes the session id and never puts the token in the URL', () => {
    create({ sessionId: 'is a/b', token: TOKEN });
    const req = http.expectOne(`${BASE}/interview-sessions/is%20a%2Fb/result`);
    expect(req.request.urlWithParams).not.toContain(TOKEN);
    req.flush(resultDto());
  });

  it('makes no request, and stays idle, without a session reference', () => {
    const { resource } = create(undefined);
    http.expectNone(RESULT_URL);
    expect(resource.status()).toBe('idle');
  });

  it('makes no request, and stays idle, when no Spring origin is configured (the notConfigured behavior)', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: INTERVIEW_API_BASE_URL, useValue: '' },
        { provide: TopicQuizMetadataService, useValue: { load: jest.fn(() => of([])) } },
        InterviewApiService
      ]
    });
    const unconfigured = TestBed.inject(InterviewApiService);
    const noHttp = TestBed.inject(HttpTestingController);
    const resource = TestBed.runInInjectionContext(() =>
      unconfigured.resultResource(() => ({ sessionId: SESSION, token: TOKEN }))
    );
    TestBed.tick();
    noHttp.expectNone(() => true);
    expect(resource.status()).toBe('idle');
    // getResult itself still reports it the old way.
    let code = '';
    unconfigured.getResult(SESSION, TOKEN).subscribe({ error: (e: InterviewApiError) => (code = e.code) });
    expect(code).toBe('BACKEND_UNAVAILABLE');
  });

  it('a different session id cancels the first request and its value is empty while the next loads', async () => {
    const { ref, resource } = create({ sessionId: SESSION, token: TOKEN });
    const first = http.expectOne(RESULT_URL);
    ref.set({ sessionId: 'is_other', token: TOKEN });
    TestBed.tick();
    expect(first.cancelled).toBe(true);
    expect(resource.status()).toBe('loading');
    expect(resource.value()).toBeUndefined();
    const second = http.expectOne(`${BASE}/interview-sessions/is_other/result`);
    second.flush({ ...resultDto(), sessionId: 'is_other' });
    await settle();
    expect(resource.value()?.sessionId).toBe('is_other');
  });

  it('clearing the reference leaves nothing behind: the late response of the old request is ignored', async () => {
    const { ref, resource } = create({ sessionId: SESSION, token: TOKEN });
    const req = http.expectOne(RESULT_URL);
    ref.set(undefined);
    TestBed.tick();
    expect(resource.status()).toBe('idle');
    // The runtime may not abort the request when the params become undefined, but it never applies its response.
    if (!req.cancelled) req.flush(resultDto());
    await Promise.resolve();
    TestBed.tick();
    expect(resource.status()).toBe('idle');
    expect(resource.value()).toBeUndefined();
  });

  it('an HTTP failure is the error status, and a body the mapper rejects is too', async () => {
    const a = create({ sessionId: SESSION, token: TOKEN });
    http.expectOne(RESULT_URL).flush('gone', { status: 404, statusText: 'Not Found' });
    await settle();
    expect(a.resource.status()).toBe('error');

    const b = create({ sessionId: 'is_bad', token: TOKEN });
    http.expectOne(`${BASE}/interview-sessions/is_bad/result`).flush({ unexpected: true });
    await settle();
    expect(b.resource.status()).toBe('error');
  });
});

describe('response bodies are validated before any mapper or state sees them (T11)', () => {
  const code = (obs: import('rxjs').Observable<unknown>): Promise<string> =>
    new Promise((resolve) =>
      obs.subscribe({ next: () => resolve('NO ERROR'), error: (e: InterviewApiError) => resolve(e.code) })
    );

  it('createSession rejects a malformed session body as UNKNOWN (retryable), never as a half-built session', async () => {
    const outcome = code(api.createSession({ mode: 'custom', difficulty: 'mixed', topicIds: ['rxjs'], questionCount: 2 }));
    http.expectOne(`${BASE}/interview-sessions`).flush({ ...activeDto(), questions: 'nope' });
    expect(await outcome).toBe('UNKNOWN');
  });

  it('resumeSession rejects a nested wrong type', async () => {
    const dto = activeDto() as unknown as { questions: { options: { optionId: unknown }[] }[] };
    dto.questions[0].options[0].optionId = '101';
    const outcome = code(api.resumeSession(SESSION, TOKEN));
    http.expectOne(`${BASE}/interview-sessions/${SESSION}`).flush(dto);
    expect(await outcome).toBe('UNKNOWN');
  });

  it('getResult, submitSession and resultResource all reject the same malformed result', async () => {
    const bad = { ...resultDto(), performance: { byTopic: 'x' } };

    const a = code(api.getResult(SESSION, TOKEN));
    http.expectOne(`${BASE}/interview-sessions/${SESSION}/result`).flush(bad);
    expect(await a).toBe('UNKNOWN');

    const b = code(api.submitSession(SESSION, TOKEN));
    http.expectOne(`${BASE}/interview-sessions/${SESSION}/submit`).flush(bad);
    expect(await b).toBe('UNKNOWN');

    const ref = signal({ sessionId: SESSION, token: TOKEN });
    const resource = TestBed.runInInjectionContext(() => api.resultResource(() => ref()));
    TestBed.tick();
    http.expectOne(`${BASE}/interview-sessions/${SESSION}/result`).flush(bad);
    await TestBed.inject(ApplicationRef).whenStable();
    expect(resource.status()).toBe('error');
  });

  it('saveAnswer and setReviewFlag reject malformed bodies', async () => {
    const a = code(api.saveAnswer(SESSION, TOKEN, 'q1', [1]));
    http.expectOne(`${BASE}/interview-sessions/${SESSION}/answers/q1`).flush({ saved: true, questionId: 'q1' });
    expect(await a).toBe('UNKNOWN');
    const b = code(api.setReviewFlag(SESSION, TOKEN, 'q1', true));
    http.expectOne(`${BASE}/interview-sessions/${SESSION}/review/q1`).flush({ questionId: 'q1', flagged: 'yes' });
    expect(await b).toBe('UNKNOWN');
  });

  it('a valid body still passes, and an unknown extra field is ignored', async () => {
    const outcome = code(api.getResult(SESSION, TOKEN));
    http.expectOne(`${BASE}/interview-sessions/${SESSION}/result`).flush({ ...resultDto(), futureField: { a: 1 } });
    expect(await outcome).toBe('NO ERROR');
  });
});

describe('the token never appears in a URL', () => {
  it('for any session-scoped call', () => {
    api.resumeSession(SESSION, TOKEN).subscribe();
    api.saveAnswer(SESSION, TOKEN, 'q1', [1]).subscribe();
    api.submitSession(SESSION, TOKEN).subscribe();
    api.getResult(SESSION, TOKEN).subscribe();

    for (const req of http.match(() => true)) {
      expect(req.request.urlWithParams).not.toContain(TOKEN);
      expect(req.request.url).not.toContain(TOKEN);
      req.flush(
        req.request.method === 'GET' && req.request.url.endsWith('/result')
          ? resultDto()
          : req.request.url.endsWith('/submit')
            ? resultDto()
            : req.request.method === 'PUT'
              ? {
                  saved: true,
                  questionId: 'q1',
                  selectedOptionIds: [1],
                  answeredCount: 1,
                  questionCount: 2
                }
              : activeDto({ sessionToken: undefined })
      );
    }
  });

  it('encodes an opaque session id into the path', () => {
    api.resumeSession('is_a/b', TOKEN).subscribe();
    const req = http.expectOne((r) => r.url.includes('interview-sessions'));
    expect(req.request.url).toContain('is_a%2Fb');
    req.flush(activeDto({ sessionToken: undefined }));
  });
});

describe('active responses carry no correctness', () => {
  it('the mapped session exposes no correctness field anywhere', (done) => {
    api.resumeSession(SESSION, TOKEN).subscribe((session) => {
      const serialized = JSON.stringify(session, (_key, value: unknown) =>
        value instanceof Map ? [...value] : value
      );
      for (const banned of ['isCorrect', 'correctOptionIds', 'explanation']) {
        expect(serialized).not.toContain(banned);
      }
      for (const question of session.questions) {
        for (const option of question.options) {
          expect(Object.keys(option).sort()).toEqual(['optionId', 'text']);
        }
      }
      done();
    });
    http
      .expectOne(`${BASE}/interview-sessions/${SESSION}`)
      .flush(activeDto({ sessionToken: undefined }));
  });
});

describe('error mapping', () => {
  const cases: [number, object, string][] = [
    [401, {}, 'UNAUTHORIZED'],
    [400, {}, 'BAD_REQUEST'],
    [409, { error: { code: 'CONFLICT', message: 'x' } }, 'CONFLICT'],
    [
      409,
      { error: { code: 'SESSION_EXPIRED', message: 'x' } },
      'SESSION_EXPIRED'
    ],
    [404, {}, 'UNAUTHORIZED'],
    [500, {}, 'BACKEND_UNAVAILABLE'],
    [418, {}, 'UNKNOWN']
  ];

  it.each(cases)('status %i maps to %s', async (status, body, code) => {
    const failure = new Promise<InterviewApiError>((resolve) => {
      api.resumeSession(SESSION, TOKEN).subscribe({ error: resolve });
    });
    http
      .expectOne(`${BASE}/interview-sessions/${SESSION}`)
      .flush(body, { status, statusText: 'err' });

    const err = await failure;
    expect(err.code).toBe(code);
    expect(err.userMessage).toBeTruthy();
  });

  it('a network failure becomes BACKEND_UNAVAILABLE and is retryable', (done) => {
    api.resumeSession(SESSION, TOKEN).subscribe({
      error: (err: InterviewApiError) => {
        expect(err.code).toBe('BACKEND_UNAVAILABLE');
        expect(err.retryable).toBe(true);
        done();
      }
    });
    http
      .expectOne(`${BASE}/interview-sessions/${SESSION}`)
      .error(new ProgressEvent('network error'));
  });

  it('never surfaces the raw backend message to the user', (done) => {
    api.submitSession(SESSION, TOKEN).subscribe({
      error: (err: InterviewApiError) => {
        expect(err.userMessage).not.toContain('SQLITE');
        expect(err.userMessage).not.toContain('constraint');
        done();
      }
    });
    http
      .expectOne(`${BASE}/interview-sessions/${SESSION}/submit`)
      .flush(
        { error: { code: 'INTERNAL', message: 'SQLITE_CONSTRAINT failed' } },
        { status: 500, statusText: 'err' }
      );
  });
});

function resultDto(): InterviewResultDto {
  return {
    sessionId: SESSION,
    status: 'submitted',
    submittedAt: '2026-08-02T10:05:00.000Z',
    submittedByExpiry: false,
    total: 2,
    answered: 1,
    unanswered: 1,
    correct: 1,
    incorrect: 0,
    percentage: 50,
    durationSeconds: 900,
    timeUsedSeconds: 300,
    timeRemainingSeconds: 600,
    config: {
      mode: 'custom',
      difficulty: 'mixed',
      topicIds: ['rxjs'],
      questionCount: 2
    },
    performance: {
      byTopic: [
        {
          topicId: 'rxjs',
          title: 'RxJS',
          correct: 1,
          incorrect: 0,
          unanswered: 1,
          total: 2,
          percentage: 50
        }
      ]
    },
    review: [
      {
        questionId: 'rxjs:q:0',
        sourceQuizId: 'rxjs',
        questionText: 'Which answer is correct?',
        type: 'single',
        options: [
          { optionId: 101, text: 'A' },
          { optionId: 102, text: 'B' }
        ],
        selectedOptionIds: [101],
        correctOptionIds: [101],
        explanation: 'Because A.',
        flagged: false
      },
      {
        questionId: 'rxjs:q:1',
        sourceQuizId: 'rxjs',
        questionText: 'Pick two',
        type: 'multiple',
        options: [
          { optionId: 201, text: 'C' },
          { optionId: 202, text: 'D' }
        ],
        selectedOptionIds: [],
        correctOptionIds: [201, 202],
        explanation: 'Because C and D.',
        flagged: false
      }
    ]
  };
}
