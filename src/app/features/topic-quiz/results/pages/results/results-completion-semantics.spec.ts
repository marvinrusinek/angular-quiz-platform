import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * The Results page is where a finished quiz becomes a stored record. These pin the rules agreed for completion (see
 * QuizCompletionService), so the wiring cannot drift: completion is recorded BEFORE the best score, from the number of
 * ANSWERED questions, and only a fully answered quiz is marked completed for this session.
 */
describe('Results page: completion semantics wiring', () => {
  const src = readFileSync(
    join(process.cwd(), 'src/app/features/topic-quiz/results/pages/results/results.component.ts'),
    'utf8'
  ).split(String.fromCharCode(13)).join('');

  it('the fresh snapshot carries how many questions were answered', () => {
    expect(src).toContain('answeredCount: countAnsweredQuestions(this.quizService, this.verdicts, total)');
  });

  it('records the attempt\'s completion BEFORE writing the best score (so a first attempt is not mistaken for a legacy record)', () => {
    const completion = src.indexOf('this.quizCompletion.recordAttempt(result.quizId, result.answeredCount, result.total)');
    const bestScore = src.indexOf('this.achievementService.recordQuizResult(result.quizId, result.percentage)');
    expect(completion).toBeGreaterThan(-1);
    expect(bestScore).toBeGreaterThan(completion);
  });

  it('a snapshot from an earlier build (no count) is left to the legacy rule, never recorded as incomplete', () => {
    expect(src).toContain("if (typeof result.answeredCount === 'number') {");
  });

  it('the session completed mark needs every question answered; an older snapshot counts as before', () => {
    expect(src).toContain('snapshot.answeredCount === undefined ||');
    expect(src).toContain('isFullyAnswered(snapshot.answeredCount, snapshot.total)');
  });

  it('the best score is still recorded for every finished attempt (independent of completion)', () => {
    expect(src).toContain('this.achievementService.recordQuizResult(result.quizId, result.percentage)');
  });
});
