import { countAnsweredQuestions, wasQuestionAnswered } from './question-attempt';

const states = new Map<number, unknown>();
jest.mock('@features/topic-quiz/session/services/verdict/authorized-correctness', () => ({
  verdictStateForDisplayIndex: (_quiz: unknown, index: number) => states.get(index) ?? null
}));

const state = (phase: string, selected: string[] = []) => ({ phase, selectedOptionTexts: selected });

describe('wasQuestionAnswered / countAnsweredQuestions: what counts as ANSWERED for a completed quiz', () => {
  beforeEach(() => states.clear());
  const quiz = (userAnswers: unknown[] = []) => ({ userAnswers });
  const answered = (index: number, userAnswers: unknown[] = []): boolean =>
    wasQuestionAnswered(quiz(userAnswers), null, index);

  it('a resolved question is answered, correct OR incorrect', () => {
    states.set(0, state('resolved', ['right']));
    states.set(1, state('resolved', ['wrong']));
    expect(answered(0)).toBe(true);
    expect(answered(1)).toBe(true);
  });

  it('a genuinely recorded PARTIAL multi-answer selection is answered', () => {
    states.set(0, state('incomplete', ['one of three']));
    expect(answered(0)).toBe(true);
  });

  it('an incomplete verdict with NOTHING selected is not answered', () => {
    states.set(0, state('incomplete', []));
    expect(answered(0)).toBe(false);
  });

  it('a question that TIMED OUT with no recorded answer is NOT answered (an expired verdict alone is not an answer)', () => {
    states.set(0, state('expired', []));
    expect(answered(0)).toBe(false);
  });

  it('a question that timed out WITH a recorded selection is answered', () => {
    states.set(0, state('expired', ['picked before time ran out']));
    expect(answered(0)).toBe(true);
  });

  it('a skipped question (no verdict, no stored answer) is not answered', () => {
    expect(answered(0)).toBe(false);
  });

  it('falls back to a stored answer when there is no verdict state', () => {
    expect(answered(0, [['stored']])).toBe(true);
    expect(answered(0, [[]])).toBe(false);
    expect(answered(1, [[ 'x' ]])).toBe(false);
  });

  it('counts answered questions across the quiz: correct + incorrect + partial yes, timed-out and skipped no', () => {
    states.set(0, state('resolved', ['a']));
    states.set(1, state('resolved', ['b']));
    states.set(2, state('incomplete', ['c']));
    states.set(3, state('expired', []));
    // question 4 skipped
    expect(countAnsweredQuestions(quiz(), null, 5)).toBe(3);
    expect(countAnsweredQuestions(quiz(), null, 0)).toBe(0);
  });
});
