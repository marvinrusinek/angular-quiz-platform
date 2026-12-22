import {
  isQuestionScoredAt,
  ScoredQuestionSources
} from './quiz-navigation.scoring';

function sources(
  over: Partial<ScoredQuestionSources> = {}
): ScoredQuestionSources {
  return {
    correctness: new Map<number, boolean>(),
    isShuffled: () => false,
    quizId: () => 'q',
    lastQuizId: () => '',
    toOriginalIndex: () => null,
    ...over
  };
}

describe('isQuestionScoredAt', () => {
  it('is true for a question scored under its own index', () => {
    expect(
      isQuestionScoredAt(2, sources({ correctness: new Map([[2, true]]) }))
    ).toBe(true);
  });

  it('is false for a wrong, unscored or missing entry', () => {
    expect(
      isQuestionScoredAt(2, sources({ correctness: new Map([[2, false]]) }))
    ).toBe(false);
    expect(isQuestionScoredAt(2, sources())).toBe(false);
  });

  it('is false, without throwing, when there is no scoring data', () => {
    expect(isQuestionScoredAt(1, sources({ correctness: null }))).toBe(false);
    expect(isQuestionScoredAt(1, sources({ correctness: undefined }))).toBe(
      false
    );
  });

  it('when not shuffled, never maps or looks up an id', () => {
    const toOriginalIndex = jest.fn(() => 0);
    const quizId = jest.fn(() => 'q');

    isQuestionScoredAt(1, sources({ toOriginalIndex, quizId }));

    expect(toOriginalIndex).not.toHaveBeenCalled();
    expect(quizId).not.toHaveBeenCalled();
  });

  it('when shuffled, checks the ORIGINAL index the display index maps to', () => {
    const toOriginalIndex = jest.fn(() => 4);

    const scored = isQuestionScoredAt(
      1,
      sources({
        correctness: new Map([[4, true]]),
        isShuffled: () => true,
        toOriginalIndex
      })
    );

    expect(scored).toBe(true);
    expect(toOriginalIndex).toHaveBeenCalledWith('q', 1);
  });

  it('a direct hit wins and skips the mapping entirely', () => {
    const toOriginalIndex = jest.fn(() => 4);

    expect(
      isQuestionScoredAt(
        1,
        sources({
          correctness: new Map([[1, true]]),
          isShuffled: () => true,
          toOriginalIndex
        })
      )
    ).toBe(true);
    expect(toOriginalIndex).not.toHaveBeenCalled();
  });

  it('an original index of 0 is valid', () => {
    expect(
      isQuestionScoredAt(
        3,
        sources({
          correctness: new Map([[0, true]]),
          isShuffled: () => true,
          toOriginalIndex: () => 0
        })
      )
    ).toBe(true);
  });

  it('uses the stored last quiz id only when the current one is empty', () => {
    const toOriginalIndex = jest.fn(() => 2);
    const base = {
      correctness: new Map([[2, true]]),
      isShuffled: () => true,
      toOriginalIndex
    };

    expect(
      isQuestionScoredAt(
        0,
        sources({ ...base, quizId: () => '', lastQuizId: () => 'last' })
      )
    ).toBe(true);
    expect(toOriginalIndex).toHaveBeenLastCalledWith('last', 0);

    const lastQuizId = jest.fn(() => 'last');
    isQuestionScoredAt(0, sources({ ...base, lastQuizId }));
    expect(lastQuizId).not.toHaveBeenCalled();
  });

  it('with no quiz id at all, does not map and is false', () => {
    const toOriginalIndex = jest.fn(() => 2);

    expect(
      isQuestionScoredAt(
        0,
        sources({
          correctness: new Map([[2, true]]),
          isShuffled: () => true,
          quizId: () => '',
          lastQuizId: () => '',
          toOriginalIndex
        })
      )
    ).toBe(false);
    expect(toOriginalIndex).not.toHaveBeenCalled();
  });

  it('an unusable mapping or a failing lookup means "not scored"', () => {
    const shuffled = { correctness: new Map([[1, true]]), isShuffled: () => true };

    for (const mapped of [null, undefined, -1, Number.NaN]) {
      expect(
        isQuestionScoredAt(0, sources({ ...shuffled, toOriginalIndex: () => mapped }))
      ).toBe(false);
    }
    expect(
      isQuestionScoredAt(
        0,
        sources({
          ...shuffled,
          toOriginalIndex: () => {
            throw new Error('lookup failed');
          }
        })
      )
    ).toBe(false);
    expect(
      isQuestionScoredAt(
        0,
        sources({
          ...shuffled,
          isShuffled: () => {
            throw new Error('state failed');
          }
        })
      )
    ).toBe(false);
  });
});
