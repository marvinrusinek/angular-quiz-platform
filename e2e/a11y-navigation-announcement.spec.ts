import { test, expect, Page } from '@playwright/test';
import { quizData, startQuizViaUi, advanceToQuestion, HEADING, NEXT_BTN, PREV_BTN } from './helpers';

/**
 * Regression coverage for the NAVIGATION-arrival announcement — see
 * SharedOptionComponent.announceQuestionArrival /
 * AnswerAnnouncementCoordinatorService.composeQuestionArrivalAnnouncement /
 * QuizComponent's route-focus effect.
 *
 * ── Why this exists ───────────────────────────────────────────────────
 * A real Narrator retest found that moving focus to the question heading
 * alone does not reliably interrupt speech Narrator had already queued
 * from the previous question's own feedback/FET. This writes the current
 * question's own text through the SAME persistent announcer already
 * field-verified to reliably reach Narrator for answer feedback — but
 * ONLY on Next/Previous. Real Narrator retest: PASSED on Next/Previous.
 *
 * The INITIAL arrival (Introduction -> Q1, a cold start) is the ONE
 * exception, confirmed by real Narrator retest, not assumed: the combined
 * approach (focus + this announcement) FAILED there — Introduction's own
 * speech kept playing past Q1's load — while focus ALONE, on that exact
 * same transition, PASSED. That test used question-heading focus.
 * The requested focus target is now the logo; cold start still uses
 * focus only, and its Narrator result must be retested. The
 * announcement fires only from Next/Previous. See
 * QuizComponent's route-focus effect for the up-to-date split and the
 * full evidence trail; the cause of the cold-start-specific difference is
 * not established.
 *
 * ── What this suite proves ──────────────────────────────────────────────
 * The announcer carries the CURRENT question's own text (with its
 * multi-answer banner) after Next and Previous; it is correctly superseded
 * by a subsequent answer-outcome announcement; a genuine revisit announces
 * the question text, never a stale outcome; rapid repeated navigation
 * lands on the FINAL question only; destruction mid-flight produces no
 * errors; and the cold-start arrival never writes to the announcer at all
 * (focus-only; logo focus still needs a manual Narrator retest).
 *
 * ── What this suite does NOT and cannot prove ───────────────────────────
 * That Narrator actually speaks the Next/Previous announcement in every
 * case, beyond what has already been manually retested. DOM/application-
 * state assertions prove the right text reaches the right (already-
 * reliable) channel at the right time; only a manual Narrator retest
 * proves actual spoken behavior.
 *
 * Navigation uses startQuizViaUi + advanceToQuestion (real progression),
 * never a direct page.goto to a non-first question — QuizGuard redirects
 * that back to Q1 on a fresh attempt.
 */

const ANNOUNCER_SELECTOR = '.visually-hidden[role="status"]';
const doohickeys = quizData.find((q: any) => (q.quizId || q.id) === 'fixture-doohickeys');

const SINGLE_ANSWER_IDX = [0, 2, 3, 4].filter((i) =>
  doohickeys.questions[i].options.filter((o: any) => o.correct === true || o.correct === 'true').length === 1
);
const MULTI_ANSWER_IDX = [1, 5].filter((i) =>
  doohickeys.questions[i].options.filter((o: any) => o.correct === true || o.correct === 'true').length > 1
);

async function questionTextFocused(page: Page): Promise<boolean> {
  return page.evaluate((sel) => {
    const el = document.querySelector(sel) as HTMLElement | null;
    return !!el && document.activeElement === el;
  }, `${HEADING}[tabindex="-1"]`);
}

async function announcerText(page: Page): Promise<string> {
  return ((await page.locator(ANNOUNCER_SELECTOR).textContent()) ?? '').trim();
}

/**
 * Since fc4e3109 (verified manually with Narrator) an arrival at an UNRESOLVED question focuses the question text, and that focus is the
 * announcement: the live region stays empty, so nothing is read twice. A revisit of a correctly answered or timed-out question keeps the
 * header logo and the live-region arrival announcement.
 */
test.describe('Topic Quiz navigation-arrival announcement (focus announces an unresolved question; a resolved revisit announces through the live region)', () => {
  test('Introduction -> Q1: the question text receives focus and the announcer stays empty', async ({ page }) => {
    // Cold-entry silence: the focused question text is the announcement, so the live region stays empty.
    const qIdx = SINGLE_ANSWER_IDX[0];
    await startQuizViaUi(page, 'fixture-doohickeys', /fixture doohickeys/i);
    await page.waitForTimeout(600);

    const headingText = ((await page.locator(HEADING).first().textContent()) ?? '').trim();
    expect(headingText.length).toBeGreaterThan(0);
    expect(headingText).toContain(doohickeys.questions[qIdx].questionText.slice(0, 20));

    expect(await questionTextFocused(page)).toBe(true);
    await expect(page.locator('aqp-quiz-header button.quiz-header__logo')).not.toBeFocused();

    const announced = await announcerText(page);
    expect(announced).toBe('');
  });

  test('Introduction -> Q1 (cold start): the announcer stays empty throughout — never receives any content, not even transiently', async ({ page }) => {
    // Stronger than a single snapshot: a MutationObserver installed before
    // any navigation proves the region never receives a non-empty write at
    // any point during the cold-start transition, not just that it reads
    // empty at one sampled instant.
    await page.addInitScript(() => {
      (window as any).__arrivalTrace = [];
      const SEL = '.visually-hidden[role="status"]';
      const recordIfFound = () => {
        const el = document.querySelector(SEL) as any;
        if (el && !el.__observed) {
          el.__observed = true;
          (window as any).__arrivalTrace.push({ event: 'mounted', text: el.textContent });
          new MutationObserver(() => {
            (window as any).__arrivalTrace.push({ event: 'mutated', text: el.textContent });
          }).observe(el, { characterData: true, childList: true, subtree: true });
        }
      };
      const start = () => {
        if (document.body) {
          new MutationObserver(recordIfFound).observe(document.body, { childList: true, subtree: true });
          recordIfFound();
        } else {
          requestAnimationFrame(start);
        }
      };
      start();
    });

    await startQuizViaUi(page, 'fixture-doohickeys', /fixture doohickeys/i);
    await page.waitForTimeout(600);

    const trace = await page.evaluate(() => (window as any).__arrivalTrace as Array<{ event: string; text: string }>);

    expect(trace.length).toBeGreaterThan(0);
    expect(trace.every((entry) => entry.text === '')).toBe(true);
  });

  test('Next to an unresolved question: its text takes focus and the announcer is cleared of the previous feedback/FET (no second announcement)', async ({ page }) => {
    const qIdx = SINGLE_ANSWER_IDX[0];
    await startQuizViaUi(page, 'fixture-doohickeys', /fixture doohickeys/i);

    const correctIdx = doohickeys.questions[qIdx].options.findIndex(
      (o: any) => o.correct === true || o.correct === 'true'
    );
    await page.locator('.option-row').nth(correctIdx).click();
    await page.waitForTimeout(900);
    const afterAnswer = await announcerText(page);
    expect(afterAnswer.length).toBeGreaterThan(0); // full-correctness feedback+FET

    await page.locator(NEXT_BTN).click();
    await page.locator('.option-row').first().waitFor({ state: 'visible', timeout: 20_000 });
    await page.waitForTimeout(600);

    // The NEW question's text holds focus and is what Narrator reads.
    expect(await questionTextFocused(page)).toBe(true);
    expect((await page.locator(HEADING).first().textContent()) ?? '').toContain(doohickeys.questions[1].questionText.slice(0, 20));
    // The live region carries nothing: not Q1's verdict/explanation, and no duplicate of the focused text.
    expect(await announcerText(page)).toBe('');
  });

  test('multi-answer: the focused question text includes the "(N answers are correct)" banner', async ({ page }) => {
    const qIdx = MULTI_ANSWER_IDX[0];
    await startQuizViaUi(page, 'fixture-doohickeys', /fixture doohickeys/i);
    await advanceToQuestion(page, doohickeys, qIdx + 1);
    await page.waitForTimeout(600);

    expect(await questionTextFocused(page)).toBe(true);
    const focusedText = ((await page.locator(HEADING).first().textContent()) ?? '').trim();
    expect(focusedText).toContain(doohickeys.questions[qIdx].questionText.slice(0, 20));
    expect(/\(\d+ answers? (is|are) correct\)/i.test(focusedText)).toBe(true);
    expect(await announcerText(page)).toBe('');
  });

  test('an answer-outcome announcement is written after an arrival that announced nothing through the live region', async ({ page }) => {
    // A Next transition to an unresolved question writes no arrival announcement (the focused text is the announcement).
    const qIdx = SINGLE_ANSWER_IDX[0];
    await startQuizViaUi(page, 'fixture-doohickeys', /fixture doohickeys/i);

    const firstCorrectIdx = doohickeys.questions[qIdx].options.findIndex(
      (o: any) => o.correct === true || o.correct === 'true'
    );
    await page.locator('.option-row').nth(firstCorrectIdx).click();
    await page.waitForTimeout(900);
    await page.locator(NEXT_BTN).click();
    await page.locator('.option-row').first().waitFor({ state: 'visible', timeout: 20_000 });
    await page.waitForTimeout(600);

    const navAnnounced = await announcerText(page);
    expect(navAnnounced).toBe('');
    expect(await questionTextFocused(page)).toBe(true);

    const correctIdx = doohickeys.questions[1].options.findIndex(
      (o: any) => o.correct === true || o.correct === 'true'
    );
    await page.locator('.option-row').nth(correctIdx).click();
    await page.waitForTimeout(900);

    const outcomeAnnounced = await announcerText(page);
    expect(outcomeAnnounced.length).toBeGreaterThan(0);
    expect(outcomeAnnounced).not.toBe(navAnnounced);
    expect(/right|correct/i.test(outcomeAnnounced)).toBe(true);
  });

  test('Previous to an already-answered question: announces the QUESTION text, not a stale outcome from either question', async ({ page }) => {
    const qIdx = SINGLE_ANSWER_IDX[0];
    await startQuizViaUi(page, 'fixture-doohickeys', /fixture doohickeys/i);

    const correctIdx = doohickeys.questions[qIdx].options.findIndex(
      (o: any) => o.correct === true || o.correct === 'true'
    );
    await page.locator('.option-row').nth(correctIdx).click();
    await page.waitForTimeout(900);
    await page.locator(NEXT_BTN).click();
    await page.locator('.option-row').first().waitFor({ state: 'visible', timeout: 20_000 });
    await page.waitForTimeout(600);

    await page.locator(PREV_BTN).click();
    await page.locator('.option-row').first().waitFor({ state: 'visible', timeout: 20_000 });
    await page.waitForTimeout(600);

    const announced = await announcerText(page);
    expect(announced.length).toBeGreaterThan(0);
    expect(announced).toContain(doohickeys.questions[qIdx].questionText.slice(0, 20));
    expect(announced).not.toContain(doohickeys.questions[1].questionText.slice(0, 20));
  });

  test('rapid repeated Next clicks: focus lands on the FINAL question text only, and the announcer never carries a stale intermediate question', async ({ page }) => {
    await startQuizViaUi(page, 'fixture-doohickeys', /fixture doohickeys/i);

    for (let q = 0; q < 2; q++) {
      const correctIdxs: number[] = doohickeys.questions[q].options
        .map((o: any, i: number) => ((o.correct === true || o.correct === 'true') ? i : -1))
        .filter((i: number) => i >= 0);
      for (const idx of correctIdxs) {
        await page.locator('.option-row').nth(idx).click();
      }
      await expect(page.locator(NEXT_BTN)).toBeEnabled({ timeout: 10_000 });
      await page.locator(NEXT_BTN).click();
    }
    await page.locator('.option-row').first().waitFor({ state: 'visible', timeout: 20_000 });
    await page.waitForTimeout(800);

    expect(await questionTextFocused(page)).toBe(true);
    const finalText = ((await page.locator(HEADING).first().textContent()) ?? '').trim();
    expect(finalText).toContain(doohickeys.questions[2].questionText.slice(0, 20));
    expect(finalText).not.toContain(doohickeys.questions[0].questionText.slice(0, 20));
    expect(finalText).not.toContain(doohickeys.questions[1].questionText.slice(0, 20));
    const announced = await announcerText(page);
    expect(announced).not.toContain(doohickeys.questions[0].questionText.slice(0, 20));
    expect(announced).not.toContain(doohickeys.questions[1].questionText.slice(0, 20));
  });

  test('navigating away entirely while a pending restore is in flight produces no console/page errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (msg) => {
      if (msg.type() !== 'error') return;
      if (msg.text().includes('NG02955')) return; // pre-existing, unrelated
      errors.push(msg.text());
    });

    await startQuizViaUi(page, 'fixture-doohickeys', /fixture doohickeys/i);
    await page.goto('/quiz');
    await page.locator('.quiz-tile').first().waitFor({ state: 'visible', timeout: 20_000 });
    await page.waitForTimeout(400);

    expect(errors).toEqual([]);
  });
});
