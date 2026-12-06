import { QUIZ_CATALOG_METADATA } from './quiz-catalog-metadata';

describe('QUIZ_CATALOG_METADATA teasers (the first-paint snapshot)', () => {
  it('gives every one of the 20 topic quizzes its own approved teaser', () => {
    expect(QUIZ_CATALOG_METADATA).toHaveLength(20);
    const teasers = QUIZ_CATALOG_METADATA.map((quiz) => quiz.teaser ?? '');
    expect(new Set(teasers.map((t) => t.toLowerCase())).size).toBe(20);
    for (const teaser of teasers) {
      expect(teaser).toBe(teaser.trim());
      expect(teaser.length).toBeGreaterThanOrEqual(45);
      expect(teaser.length).toBeLessThanOrEqual(85);
    }
  });

  it('keeps every summary: a teaser never replaces or equals it', () => {
    for (const quiz of QUIZ_CATALOG_METADATA) {
      expect(quiz.summary.trim().length).toBeGreaterThan(0);
      expect(quiz.teaser).not.toBe(quiz.summary);
    }
  });

  it('carries the two wording revisions agreed for Angular Testing and Angular-CLI', () => {
    const byId = new Map(QUIZ_CATALOG_METADATA.map((quiz) => [quiz.quizId, quiz.teaser]));
    expect(byId.get('testing')).toBe('How confident are you in testing your Angular applications?');
    expect(byId.get('angular-cli')).toBe('Master the Angular CLI and streamline your development workflow.');
  });
});
