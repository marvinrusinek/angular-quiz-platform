import { DtoShapeError } from '@core/http/dto-guards';
import {
  parseActiveSession,
  parseResult,
  parseReviewFlagResponse,
  parseSaveAnswerResponse
} from './interview-api.validators';

type Json = Record<string, unknown>;

const SECRET_TEXT = 'SECRET-QUESTION-TEXT-do-not-log';

const config = (): Json => ({ mode: 'custom', difficulty: 'mixed', topicIds: ['rxjs'], questionCount: 2 });

const activeQuestion = (): Json => ({
  questionId: 'rxjs:q:0',
  sourceQuizId: 'rxjs',
  questionText: SECRET_TEXT,
  type: 'single',
  options: [
    { optionId: 101, text: 'A' },
    { optionId: 102, text: 'B' }
  ],
  flagged: false
});

const session = (): Json => ({
  sessionId: 'is_abc',
  sessionToken: 'a'.repeat(43),
  status: 'active',
  createdAt: '2026-08-02T10:00:00.000Z',
  expiresAt: '2026-08-02T10:15:00.000Z',
  durationSeconds: 900,
  remainingSeconds: 900,
  config: config(),
  questions: [activeQuestion()],
  answers: [{ questionId: 'rxjs:q:0', selectedOptionIds: [101] }]
});

const result = (): Json => ({
  sessionId: 'is_abc',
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
  config: config(),
  performance: {
    byTopic: [{ topicId: 'rxjs', title: 'RxJS', correct: 1, incorrect: 0, unanswered: 1, total: 2, percentage: 50 }]
  },
  review: [
    {
      questionId: 'rxjs:q:0',
      sourceQuizId: 'rxjs',
      questionText: SECRET_TEXT,
      type: 'single',
      options: [{ optionId: 101, text: 'A' }],
      selectedOptionIds: [101],
      correctOptionIds: [101],
      explanation: 'Because A.',
      flagged: false
    }
  ]
});

/** Fails with a DtoShapeError at exactly `path`, and the message never contains a received value. */
function expectShapeError(fn: () => unknown, path: string): void {
  let caught: unknown;
  try {
    fn();
  } catch (e) {
    caught = e;
  }
  expect(caught).toBeInstanceOf(DtoShapeError);
  expect((caught as DtoShapeError).path).toBe(path);
  expect((caught as DtoShapeError).message).not.toContain(SECRET_TEXT);
}

const mutate = (base: Json, apply: (copy: Json) => void): Json => {
  const copy = JSON.parse(JSON.stringify(base)) as Json;
  apply(copy);
  return copy;
};

describe('parseActiveSession', () => {
  it('accepts a valid session, with or without the one-time token', () => {
    expect(parseActiveSession(session()).sessionId).toBe('is_abc');
    expect(parseActiveSession(mutate(session(), (s) => delete s['sessionToken'])).sessionToken).toBeUndefined();
    expect(parseActiveSession(mutate(session(), (s) => (s['sessionToken'] = null))).sessionToken).toBeUndefined();
  });

  it('accepts optional config and snippet fields as absent or null, and ignores unknown extras without copying them', () => {
    const body = mutate(session(), (s) => {
      (s['config'] as Json)['presetId'] = null;
      (s['config'] as Json)['surprise'] = 1;
      s['unexpected'] = { nested: true };
      ((s['questions'] as Json[])[0] as Json)['codeSnippet'] = { language: 'typescript', code: 'let a = 1;', filename: null };
    });
    const dto = parseActiveSession(body) as unknown as Json;
    expect(dto['unexpected']).toBeUndefined();
    expect((dto['config'] as Json)['surprise']).toBeUndefined();
    expect(((dto['questions'] as Json[])[0] as Json)['codeSnippet']).toEqual({ language: 'typescript', code: 'let a = 1;' });
  });

  it.each([
    ['a non-object body', () => 'nope', 'session'],
    ['an array body', () => [], 'session'],
    ['null', () => null, 'session'],
    ['a missing sessionId', () => mutate(session(), (s) => delete s['sessionId']), 'session.sessionId'],
    ['a numeric sessionId', () => mutate(session(), (s) => (s['sessionId'] = 7)), 'session.sessionId'],
    ['a token of the wrong type', () => mutate(session(), (s) => (s['sessionToken'] = 5)), 'session.sessionToken'],
    ['a wrong status', () => mutate(session(), (s) => (s['status'] = 'submitted')), 'session.status'],
    ['a string duration', () => mutate(session(), (s) => (s['durationSeconds'] = '900')), 'session.durationSeconds'],
    ['a NaN remaining time', () => mutate(session(), (s) => (s['remainingSeconds'] = null)), 'session.remainingSeconds'],
    ['a missing config', () => mutate(session(), (s) => delete s['config']), 'session.config'],
    ['a wrong config mode', () => mutate(session(), (s) => ((s['config'] as Json)['mode'] = 'x')), 'session.config.mode'],
    ['topicIds that are not strings', () => mutate(session(), (s) => ((s['config'] as Json)['topicIds'] = [1])), 'session.config.topicIds[0]'],
    ['questions that are not an array', () => mutate(session(), (s) => (s['questions'] = {})), 'session.questions'],
    ['a question without text', () => mutate(session(), (s) => delete ((s['questions'] as Json[])[0] as Json)['questionText']), 'session.questions[0].questionText'],
    ['an unknown question type', () => mutate(session(), (s) => (((s['questions'] as Json[])[0] as Json)['type'] = 'essay')), 'session.questions[0].type'],
    ['a non-boolean flagged', () => mutate(session(), (s) => (((s['questions'] as Json[])[0] as Json)['flagged'] = 'no')), 'session.questions[0].flagged'],
    ['an option with a string id', () => mutate(session(), (s) => ((((s['questions'] as Json[])[0] as Json)['options'] as Json[])[1]['optionId'] = '102')), 'session.questions[0].options[1].optionId'],
    ['a snippet without code', () => mutate(session(), (s) => (((s['questions'] as Json[])[0] as Json)['codeSnippet'] = { language: 'html' })), 'session.questions[0].codeSnippet.code'],
    ['an answer with non-number ids', () => mutate(session(), (s) => ((s['answers'] as Json[])[0]['selectedOptionIds'] = ['101'])), 'session.answers[0].selectedOptionIds[0]']
  ])('rejects %s', (_name, body, path) => {
    expectShapeError(() => parseActiveSession(body()), path);
  });
});

describe('parseResult', () => {
  it('accepts a valid result and keeps the review', () => {
    const dto = parseResult(result());
    expect(dto.review[0].correctOptionIds).toEqual([101]);
    expect(dto.performance.byTopic[0].title).toBe('RxJS');
  });

  it('ignores unknown extras at every level', () => {
    const body = mutate(result(), (r) => {
      r['extra'] = 1;
      (((r['review'] as Json[])[0] as Json)['extraNested'] = true);
      (((r['performance'] as Json)['byTopic'] as Json[])[0]['extra'] = 'x');
    });
    const dto = parseResult(body) as unknown as Json;
    expect(dto['extra']).toBeUndefined();
    expect(((dto['review'] as Json[])[0] as Json)['extraNested']).toBeUndefined();
  });

  it.each([
    ['a wrong status', () => mutate(result(), (r) => (r['status'] = 'active')), 'result.status'],
    ['a missing submittedAt', () => mutate(result(), (r) => delete r['submittedAt']), 'result.submittedAt'],
    ['a non-boolean submittedByExpiry', () => mutate(result(), (r) => (r['submittedByExpiry'] = 0)), 'result.submittedByExpiry'],
    ['a string total', () => mutate(result(), (r) => (r['total'] = '2')), 'result.total'],
    ['a missing performance', () => mutate(result(), (r) => delete r['performance']), 'result.performance'],
    ['byTopic that is not an array', () => mutate(result(), (r) => ((r['performance'] as Json)['byTopic'] = null)), 'result.performance.byTopic'],
    ['a bucket without a title', () => mutate(result(), (r) => delete (((r['performance'] as Json)['byTopic'] as Json[])[0] as Json)['title']), 'result.performance.byTopic[0].title'],
    ['a bucket percentage of the wrong type', () => mutate(result(), (r) => ((((r['performance'] as Json)['byTopic'] as Json[])[0] as Json)['percentage'] = '50')), 'result.performance.byTopic[0].percentage'],
    ['a missing review', () => mutate(result(), (r) => delete r['review']), 'result.review'],
    ['a review question without correctOptionIds', () => mutate(result(), (r) => delete ((r['review'] as Json[])[0] as Json)['correctOptionIds']), 'result.review[0].correctOptionIds'],
    ['correctOptionIds with a string', () => mutate(result(), (r) => (((r['review'] as Json[])[0] as Json)['correctOptionIds'] = [101, '102'])), 'result.review[0].correctOptionIds[1]'],
    ['a review option without text', () => mutate(result(), (r) => delete ((((r['review'] as Json[])[0] as Json)['options'] as Json[])[0] as Json)['text']), 'result.review[0].options[0].text'],
    ['a non-string explanation', () => mutate(result(), (r) => (((r['review'] as Json[])[0] as Json)['explanation'] = null)), 'result.review[0].explanation'],
    ['an unknown review question type', () => mutate(result(), (r) => (((r['review'] as Json[])[0] as Json)['type'] = 'x')), 'result.review[0].type']
  ])('rejects %s', (_name, body, path) => {
    expectShapeError(() => parseResult(body()), path);
  });
});

describe('parseSaveAnswerResponse / parseReviewFlagResponse', () => {
  const saved = (): Json => ({ saved: true, questionId: 'q', selectedOptionIds: [1, 2], answeredCount: 1, questionCount: 2 });

  it('accept valid bodies and ignore extras', () => {
    expect(parseSaveAnswerResponse({ ...saved(), extra: 1 }).selectedOptionIds).toEqual([1, 2]);
    expect(parseReviewFlagResponse({ questionId: 'q', flagged: true, extra: 1 })).toEqual({ questionId: 'q', flagged: true });
  });

  it.each([
    ['saved not true', () => parseSaveAnswerResponse({ ...saved(), saved: false }), 'response.saved'],
    ['ids of the wrong type', () => parseSaveAnswerResponse({ ...saved(), selectedOptionIds: ['1'] }), 'response.selectedOptionIds[0]'],
    ['a missing count', () => parseSaveAnswerResponse(mutate(saved(), (s) => delete s['answeredCount'])), 'response.answeredCount'],
    ['a non-boolean flagged', () => parseReviewFlagResponse({ questionId: 'q', flagged: 'yes' }), 'response.flagged'],
    ['a missing question id', () => parseReviewFlagResponse({ flagged: true }), 'response.questionId'],
    ['a non-object', () => parseReviewFlagResponse(undefined), 'response']
  ])('reject %s', (_name, run, path) => {
    expectShapeError(run, path);
  });
});
