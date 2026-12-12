import { SelectionMessageService } from './selection-message.service';

/**
 * After a page refresh the selections are cleared, so a question answered WRONG or only partially looks fresh; the start-of-quiz and
 * fresh-question prompts must not replace its restored message. This read-only probe says whether the verdict holds such an answer.
 */
function probe(state: Record<string, unknown> | null, ids = true): boolean {
  const fake: any = {
    quizService: {
      quizId: ids ? 'quiz-1' : '',
      getQuestionsInDisplayOrder: () => [{ questionText: 'Q0' }]
    },
    verdicts: { verdictFor: () => state }
  };
  return (
    SelectionMessageService.prototype as any
  ).hasUnfinishedAnswerInVerdict.call(fake, 0);
}

describe('SelectionMessageService.hasUnfinishedAnswerInVerdict', () => {
  const picks = (pairs: Array<[string, boolean]>) => new Map(pairs);

  it('is true for a wrong single-answer pick (resolved incorrect)', () => {
    expect(
      probe({
        phase: 'resolved',
        isResolvedCorrect: false,
        selectedVerdicts: picks([['b', false]])
      })
    ).toBe(true);
  });

  it('is true for a partially answered question (incomplete, with judged picks)', () => {
    expect(
      probe({
        phase: 'incomplete',
        isResolvedCorrect: null,
        selectedVerdicts: picks([['a', true]])
      })
    ).toBe(true);
  });

  it('is false for a correctly answered question (it keeps its own path)', () => {
    expect(
      probe({
        phase: 'resolved',
        isResolvedCorrect: true,
        selectedVerdicts: picks([['a', true]])
      })
    ).toBe(false);
  });

  it('is false when the verdict holds no picks, and never throws', () => {
    expect(
      probe({
        phase: 'idle',
        isResolvedCorrect: null,
        selectedVerdicts: picks([])
      })
    ).toBe(false);
    expect(probe(null)).toBe(false);
    expect(probe({ phase: 'idle', selectedVerdicts: picks([]) }, false)).toBe(
      false
    );
  });
});
