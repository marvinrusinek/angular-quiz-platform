import {
  answeredPercent,
  clampAnsweredCount,
  formatAnsweredCount,
  isFullyAnswered
} from './quiz-completion-progress';

describe('quiz completion progress helpers', () => {
  describe('clampAnsweredCount', () => {
    it('keeps a valid count', () => {
      expect(clampAnsweredCount(7, 10)).toBe(7);
    });

    it('caps at the total and floors at zero', () => {
      expect(clampAnsweredCount(99, 10)).toBe(10);
      expect(clampAnsweredCount(-4, 10)).toBe(0);
    });

    it('floors a fraction and treats NaN or Infinity as zero answered', () => {
      expect(clampAnsweredCount(6.9, 10)).toBe(6);
      expect(clampAnsweredCount(Number.NaN, 10)).toBe(0);
      expect(clampAnsweredCount(Number.POSITIVE_INFINITY, 10)).toBe(0);
    });
  });

  describe('isFullyAnswered', () => {
    it('is true only when every question was answered', () => {
      expect(isFullyAnswered(10, 10)).toBe(true);
      expect(isFullyAnswered(9, 10)).toBe(false);
      expect(isFullyAnswered(0, 10)).toBe(false);
    });

    it('counts more than the total as fully answered', () => {
      expect(isFullyAnswered(12, 10)).toBe(true);
    });

    it('is false for a quiz with no usable total', () => {
      expect(isFullyAnswered(0, 0)).toBe(false);
      expect(isFullyAnswered(5, -1)).toBe(false);
      expect(isFullyAnswered(5, Number.NaN)).toBe(false);
    });
  });

  describe('answeredPercent', () => {
    it('is the whole-percent answered', () => {
      expect(answeredPercent(7, 10)).toBe(70);
      expect(answeredPercent(1, 3)).toBe(33);
      expect(answeredPercent(2, 3)).toBe(67);
      expect(answeredPercent(10, 10)).toBe(100);
      expect(answeredPercent(0, 10)).toBe(0);
    });

    it('stays within 0 to 100', () => {
      expect(answeredPercent(15, 10)).toBe(100);
      expect(answeredPercent(-3, 10)).toBe(0);
    });

    it('is null when a count is unknown or the total is not above zero', () => {
      expect(answeredPercent(null, 10)).toBeNull();
      expect(answeredPercent(5, null)).toBeNull();
      expect(answeredPercent(undefined, undefined)).toBeNull();
      expect(answeredPercent(5, 0)).toBeNull();
      expect(answeredPercent(5, Number.NaN)).toBeNull();
    });
  });

  describe('formatAnsweredCount', () => {
    it('formats known counts as "answered/total"', () => {
      expect(formatAnsweredCount(7, 10)).toBe('7/10');
      expect(formatAnsweredCount(0, 5)).toBe('0/5');
    });

    it('never shows more answered than the total', () => {
      expect(formatAnsweredCount(12, 10)).toBe('10/10');
    });

    it('is null when a count is unknown or the total is not above zero', () => {
      expect(formatAnsweredCount(null, 10)).toBeNull();
      expect(formatAnsweredCount(3, null)).toBeNull();
      expect(formatAnsweredCount(3, 0)).toBeNull();
    });
  });
});
