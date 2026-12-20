import { DtoShapeError } from '@core/http/dto-guards';
import { parseQuestionStart, parseTopicQuizReview } from './topic-quiz-attempt.validators';

type Json = Record<string, unknown>;
const SECRET = 'SECRET-ANSWER-TEXT-do-not-log';

const start = (): Json => ({ questionReceipt: 'rcpt|abc', startedAt: 1000, expiresAt: 31_000 });
const review = (): Json => ({
  quizId: 'rxjs',
  questions: [{ questionText: 'Q1?', correctOptionTexts: [SECRET, 'B'], explanation: 'Because.' }]
});
const mutate = (base: Json, apply: (c: Json) => void): Json => {
  const c = JSON.parse(JSON.stringify(base)) as Json;
  apply(c);
  return c;
};
function expectShape(fn: () => unknown, path: string): void {
  let caught: unknown;
  try {
    fn();
  } catch (e) {
    caught = e;
  }
  expect(caught).toBeInstanceOf(DtoShapeError);
  expect((caught as DtoShapeError).path).toBe(path);
  expect((caught as DtoShapeError).message).not.toContain(SECRET);
}

describe('parseQuestionStart', () => {
  it('accepts a valid body and ignores unknown extras', () => {
    const dto = parseQuestionStart({ ...start(), future: { a: 1 } }) as unknown as Json;
    expect(dto).toEqual(start());
  });
  it.each([
    ['a non-object', () => 'x', 'response'],
    ['a missing receipt', () => mutate(start(), (s) => delete s['questionReceipt']), 'response.questionReceipt'],
    ['an empty receipt', () => mutate(start(), (s) => (s['questionReceipt'] = '')), 'response.questionReceipt'],
    ['a numeric receipt', () => mutate(start(), (s) => (s['questionReceipt'] = 5)), 'response.questionReceipt'],
    ['a string startedAt', () => mutate(start(), (s) => (s['startedAt'] = '1000')), 'response.startedAt'],
    ['a null expiresAt', () => mutate(start(), (s) => (s['expiresAt'] = null)), 'response.expiresAt'],
    ['an infinite expiresAt', () => mutate(start(), (s) => (s['expiresAt'] = Number.POSITIVE_INFINITY)), 'response.expiresAt']
  ])('rejects %s', (_n, body, path) => expectShape(() => parseQuestionStart(body()), path));
});

describe('parseTopicQuizReview', () => {
  it('accepts a valid review, empty arrays and an empty explanation, and ignores extras', () => {
    expect(parseTopicQuizReview(review()).questions[0].correctOptionTexts).toEqual([SECRET, 'B']);
    expect(parseTopicQuizReview({ quizId: 'q', questions: [], extra: 1 }).questions).toEqual([]);
    expect(
      parseTopicQuizReview({ quizId: 'q', questions: [{ questionText: 't', correctOptionTexts: [], explanation: '', extra: 1 }] }).questions[0]
    ).toEqual({ questionText: 't', correctOptionTexts: [], explanation: '' });
  });
  it.each([
    ['null', () => null, 'response'],
    ['a missing quizId', () => mutate(review(), (s) => delete s['quizId']), 'response.quizId'],
    ['questions that are not an array', () => mutate(review(), (s) => (s['questions'] = 'x')), 'response.questions'],
    ['a question that is not an object', () => mutate(review(), (s) => (s['questions'] = [1])), 'response.questions[0]'],
    ['a missing questionText', () => mutate(review(), (s) => delete ((s['questions'] as Json[])[0] as Json)['questionText']), 'response.questions[0].questionText'],
    ['correctOptionTexts that is not an array', () => mutate(review(), (s) => (((s['questions'] as Json[])[0] as Json)['correctOptionTexts'] = 'A')), 'response.questions[0].correctOptionTexts'],
    ['a non-string correct option', () => mutate(review(), (s) => (((s['questions'] as Json[])[0] as Json)['correctOptionTexts'] = ['A', 2])), 'response.questions[0].correctOptionTexts[1]'],
    ['a non-string explanation', () => mutate(review(), (s) => (((s['questions'] as Json[])[0] as Json)['explanation'] = null)), 'response.questions[0].explanation']
  ])('rejects %s', (_n, body, path) => expectShape(() => parseTopicQuizReview(body()), path));
});
