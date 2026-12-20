import { test, expect, Page } from '@playwright/test';
import { tsQuiz, diQuiz, HEADING, findQuestionIn, startQuizViaUi, advanceToQuestion } from './helpers';

/**
 * Cold-load options-render guard.
 *
 * Loading DIRECTLY into a question route (page.goto / reload, not a
 * click-through from the intro) is the path that intermittently failed to
 * render options — fixed 2026-06-13 with: (1) the render-gate made reactive to
 * quiz-data load (combinedQuestionDataView tracks questionsSig), (2) a
 * create-on-ready self-heal effect for the dynamic answer component, and
 * (3) eager-bundling AnswerComponent (no lazy chunk to fail-fetch).
 *
 * e2e can't reproduce the timing RACE deterministically, but it can assert the
 * invariant — options always render on a direct deep-link / reload — which a
 * hard regression (gate stuck empty, component never created) would break.
 * Run with --repeat-each to also probe the race.
 */

async function assertOptionsRender(page: Page, quizId: string, oneBasedIndex: number, quiz: any) {
  const rows = page.locator('.option-row');
  await rows.first().waitFor({ state: 'visible', timeout: 20_000 });

  // Options actually rendered (not an empty container).
  const expectedCount = quiz.questions[oneBasedIndex - 1].options.length;
  expect(await rows.count()).toBe(expectedCount);

  // Heading rendered a real question (not blank), and it's a known quiz question.
  await expect(page.locator(HEADING)).not.toBeEmpty();
  await expect
    .poll(async () => (findQuestionIn(quiz, (await page.locator(HEADING).textContent()) ?? '') ? 'ok' : 'no'),
      { timeout: 8000 })
    .toBe('ok');
}

test.describe('cold load — options render on direct deep-link', () => {
  test('fixture-widgets Q1 renders options on a fresh deep-link', async ({ page }) => {
    await page.goto('/quiz/question/fixture-widgets/1');
    await assertOptionsRender(page, 'fixture-widgets', 1, tsQuiz);
  });

  /**
   * QuizGuard's current policy (see quiz-guard.ts, "direct entry to any valid index"; the pagination dots rely on it): a direct request
   * for an in-range question opens exactly that question and is not redirected. What the guard must NOT do is create or advance
   * anything: merely REQUESTING the URL (a guard READ) mints no attempt and persists no unlock. (An earlier version of this spec
   * asserted a redirect to question 1; that policy was replaced by the exact-question rule, so the redirect expectation was stale.)
   */
  test('an unearned direct request for a mid-quiz question opens that question, and the guard read alone creates or advances no attempt', async ({ page }) => {
    const idx = Math.min(4, tsQuiz.questions.length);
    await page.goto(`/quiz/question/fixture-widgets/${idx}`);

    // The requested question itself opens: the URL stays and its options render.
    await expect(page).toHaveURL(new RegExp(`/quiz/question/fixture-widgets/${idx}$`), { timeout: 15_000 });
    await assertOptionsRender(page, 'fixture-widgets', idx, tsQuiz);

    // A pure guard READ (this request never answered anything, never
    // clicked Next) must never mint an attempt or persist any unlock —
    // QuizProgressionService.unlockThrough() is the ONLY place that may do
    // either, and it is reached only through an approved forward-progression
    // call, never through the guard's own evaluation. See its doc comment.
    const state = await page.evaluate(() => ({
      attemptId: sessionStorage.getItem('currentAttemptId'),
      furthestUnlocked: sessionStorage.getItem('furthestUnlockedQuestion:v1'),
    }));
    expect(state.attemptId, 'a guard read alone must never mint an attempt').toBeNull();
    expect(state.furthestUnlocked, 'a guard read alone must never persist an unlock').toBeNull();
  });

  test('fixture-gadgets Q1 (from the multi-answer bank) renders options on a fresh deep-link', async ({ page }) => {
    await page.goto('/quiz/question/fixture-gadgets/1');
    await assertOptionsRender(page, 'fixture-gadgets', 1, diQuiz);
  });

  /**
   * UPDATED: a reload only legitimately reaches question 3 by first EARNING
   * it — start through the public UI and progress there for real, THEN
   * reload the resulting URL. A direct goto straight to question 3 with no
   * progress is the same bypass the test above now covers; this one instead
   * pins the thing that must still work — a reload of an ALREADY-unlocked
   * question keeps rendering it, not just after a cold direct load of it.
   */
  test('a reload of a LEGITIMATELY-reached question keeps rendering it (earned location/state survives)', async ({ page }) => {
    const idx = Math.min(3, tsQuiz.questions.length);
    await startQuizViaUi(page, 'fixture-widgets', /fixture widgets/i);
    await advanceToQuestion(page, tsQuiz, idx);
    await assertOptionsRender(page, 'fixture-widgets', idx, tsQuiz);

    await page.reload();

    // The reload must NOT relock — sessionStorage (attemptId + the
    // furthest-unlocked marker) survives an in-tab reload by design.
    await expect(page).toHaveURL(new RegExp(`/quiz/question/fixture-widgets/${idx}$`), { timeout: 15_000 });
    await assertOptionsRender(page, 'fixture-widgets', idx, tsQuiz);
  });
});
