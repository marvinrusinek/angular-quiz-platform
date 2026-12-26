import {
  isLastQuestionPosition,
  questionIndexFromPath,
  returnedToLastQuestionIndex,
  shouldShowResults
} from './results-visibility';

describe('Results position and visibility rules', () => {
  describe('questionIndexFromPath (the route number is 1-based, the index 0-based)', () => {
    it('reads the question number from the route', () => {
      expect(questionIndexFromPath('/quiz/question/typescript/1')).toBe(0);
      expect(questionIndexFromPath('/quiz/question/typescript/10')).toBe(9);
      expect(questionIndexFromPath('/question/forms/3/')).toBe(2);
    });

    it('is -1 when the path does not name a question', () => {
      expect(questionIndexFromPath('/quiz')).toBe(-1);
      expect(questionIndexFromPath('/quiz/results/typescript')).toBe(-1);
      expect(questionIndexFromPath('')).toBe(-1);
    });

    it('is -1 for question 0 (the number is 1-based)', () => {
      expect(questionIndexFromPath('/quiz/question/typescript/0')).toBe(-1);
      expect(questionIndexFromPath('/quiz/question/typescript/00')).toBe(-1);
    });

    it('is -1 for a non-numeric or negative number', () => {
      expect(questionIndexFromPath('/quiz/question/typescript/abc')).toBe(-1);
      expect(questionIndexFromPath('/quiz/question/typescript/-2')).toBe(-1);
    });
  });

  describe('isLastQuestionPosition', () => {
    it('is true when the component index names the last question', () => {
      expect(isLastQuestionPosition(10, 9, -1)).toBe(true);
    });

    it('is true when the URL names the last question even though the component index still reads 0 (browser Back from Results)', () => {
      expect(isLastQuestionPosition(10, 0, 9)).toBe(true);
    });

    it('is false anywhere else, and with no questions known', () => {
      expect(isLastQuestionPosition(10, 8, 8)).toBe(false);
      expect(isLastQuestionPosition(10, 0, -1)).toBe(false);
      expect(isLastQuestionPosition(0, 0, -1)).toBe(false);
      expect(isLastQuestionPosition(0, -1, -1)).toBe(false); // -1 === total - 1 must not count as last
    });
  });

  describe('shouldShowResults', () => {
    const make = (over: Partial<Parameters<typeof shouldShowResults>[0]> = {}) => {
      const hasReachedResults = jest.fn(() => false);
      const canSubmitFinal = jest.fn(() => false);
      const inputs = {
        effectiveTotal: 10,
        idx: 9,
        urlIdx: 9,
        hasReachedResults,
        canSubmitFinal,
        ...over
      };
      return { inputs, hasReachedResults, canSubmitFinal };
    };

    it('is hidden on an earlier question, and reads neither the marker nor the verdict there', () => {
      const { inputs, hasReachedResults, canSubmitFinal } = make({ idx: 3, urlIdx: 3 });

      expect(shouldShowResults(inputs)).toBe(false);
      expect(hasReachedResults).not.toHaveBeenCalled();
      expect(canSubmitFinal).not.toHaveBeenCalled();
    });

    it('is shown after a round trip to Results, before and without asking about the answer', () => {
      const { inputs, hasReachedResults, canSubmitFinal } = make();
      hasReachedResults.mockReturnValue(true);

      expect(shouldShowResults(inputs)).toBe(true);
      expect(canSubmitFinal).not.toHaveBeenCalled();
    });

    it('otherwise follows the last question\'s own verified answer', () => {
      const verified = make();
      verified.canSubmitFinal.mockReturnValue(true);
      const pending = make();

      expect(shouldShowResults(verified.inputs)).toBe(true);
      expect(shouldShowResults(pending.inputs)).toBe(false);
    });

    it('asks the marker first, then the verdict, each once', () => {
      const order: string[] = [];
      const { inputs, hasReachedResults, canSubmitFinal } = make();
      hasReachedResults.mockImplementation(() => (order.push('marker'), false));
      canSubmitFinal.mockImplementation(() => (order.push('verdict'), true));

      expect(shouldShowResults(inputs)).toBe(true);
      expect(order).toEqual(['marker', 'verdict']);
    });

    it('treats the URL as an equal authority for "last" (a rebuilt component still at index 0)', () => {
      const { inputs, hasReachedResults } = make({ idx: 0, urlIdx: 9 });
      hasReachedResults.mockReturnValue(true);

      expect(shouldShowResults(inputs)).toBe(true);
    });

    it('is visibility only: it never decides whether Results may be opened', () => {
      // a verified last answer shows the button even if a check elsewhere is pending: that is the eligibility rule, applied by the caller
      const { inputs, canSubmitFinal } = make();
      canSubmitFinal.mockReturnValue(true);

      expect(shouldShowResults(inputs)).toBe(true);
    });
  });

  describe('returnedToLastQuestionIndex', () => {
    it('prefers the URL index and returns it only when it is the last question', () => {
      expect(returnedToLastQuestionIndex(9, 0, 10)).toBe(9);
      expect(returnedToLastQuestionIndex(4, 9, 10)).toBeNull(); // the URL wins over a component index that says last
    });

    it('falls back to the component index when the URL names no question', () => {
      expect(returnedToLastQuestionIndex(-1, 9, 10)).toBe(9);
      expect(returnedToLastQuestionIndex(-1, 2, 10)).toBeNull();
    });

    it('has nothing to restore with no questions', () => {
      expect(returnedToLastQuestionIndex(-1, 0, 0)).toBeNull();
      expect(returnedToLastQuestionIndex(0, 0, 0)).toBeNull();
    });
  });
});
