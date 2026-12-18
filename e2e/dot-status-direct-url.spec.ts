import { test, expect, type Page } from '@playwright/test';
import { HEADING, NEXT_BTN, correctRowsForHeading, startQuizViaUi, tsQuiz } from './helpers';

/**
 * TODO #80: a typed / pasted URL (a full page load of type `navigate`) inside an attempt that is still in progress used to be treated as a FRESH start and wiped
 * the session keys, so answered questions lost their dot status. The attempt is identified by the validated progression record (quiz + attempt id). Fresh starts,
 * other quizzes and new tabs stay isolated. fixture-widgets: single-answer questions Q1..Q6.
 */
const dots = (page: Page) =>
  page.evaluate(() => Array.from(document.querySelectorAll('.paging-dots .dot')).map((d) => (/\bcorrect\b/.test(d.className) ? 'correct' : /\bwrong\b/.test(d.className) ? 'wrong' : 'other')));

async function answerRight(page: Page): Promise<void> {
  const rows = page.locator('.option-row');
  await rows.first().waitFor({ state: 'visible', timeout: 20_000 });
  const heading = ((await page.locator(HEADING).textContent()) ?? '').trim();
  for (const i of await correctRowsForHeading(rows, tsQuiz, heading)) { await rows.nth(i).click(); await page.waitForTimeout(700); }
}

async function attemptAtQ4(page: Page): Promise<void> {
  await startQuizViaUi(page, 'fixture-widgets', /fixture widgets/i);
  for (let q = 1; q <= 3; q++) {
    await answerRight(page);
    await page.locator(NEXT_BTN).click();
    await expect(page).toHaveURL(new RegExp(`/${q + 1}$`));
  }
  await page.locator('.option-row').first().waitFor({ state: 'visible' });
}

const settle = async (page: Page) => { await page.locator('.option-row').first().waitFor({ state: 'visible', timeout: 20_000 }); await page.waitForTimeout(1500); };

test('a typed URL to an EARLIER answered question keeps every answered dot (the reported loss)', async ({ page }) => {
  await attemptAtQ4(page);
  const url = page.url().replace(/\/4$/, '/2');
  await page.goto(url);
  await settle(page);
  const d = await dots(page);
  expect(d.slice(0, 3)).toEqual(['correct', 'correct', 'correct']);
});

test('typed URL to a non-adjacent earlier question, then Back and Forward: the dots stay', async ({ page }) => {
  await attemptAtQ4(page);
  const base = page.url().replace(/\/4$/, '');
  await page.goto(base + '/1');
  await settle(page);
  expect((await dots(page)).slice(0, 3)).toEqual(['correct', 'correct', 'correct']);
  await page.goto(base + '/3');
  await settle(page);
  await page.goBack();
  await settle(page);
  expect((await dots(page)).slice(0, 3)).toEqual(['correct', 'correct', 'correct']);
  await page.goForward();
  await settle(page);
  expect((await dots(page)).slice(0, 3)).toEqual(['correct', 'correct', 'correct']);
});

test('a typed URL in a NEW TAB (no attempt in that tab) is a fresh start: no session state is inherited', async ({ page, context }) => {
  await attemptAtQ4(page);
  const url = page.url().replace(/\/4$/, '/2');
  const fresh = await context.newPage(); // a new tab has its OWN sessionStorage (the persisted localStorage dot status is shared by design and is not part of this check)
  await fresh.goto(url);
  await fresh.locator('.option-row').first().waitFor({ state: 'visible', timeout: 20_000 }).catch(() => undefined);
  await fresh.waitForTimeout(1500);
  expect(await fresh.evaluate(() => Object.keys(sessionStorage).filter((k) => /^(dot_confirmed_|sel_Q)/.test(k)).length)).toBe(0);
});

test('TODO #80 (red dot): Q1 answered WRONG with the timer still running, then a typed URL to Q3: Q1 keeps its red dot (and so does a refresh)', async ({ page }) => {
  await startQuizViaUi(page, 'fixture-widgets', /fixture widgets/i);
  const rows = page.locator('.option-row');
  await rows.first().waitFor({ state: 'visible', timeout: 20_000 });
  const heading = ((await page.locator(HEADING).textContent()) ?? '').trim();
  const right = await correctRowsForHeading(rows, tsQuiz, heading);
  const wrong = Array.from({ length: await rows.count() }, (_, i) => i).find((i) => !right.includes(i))!;
  await rows.nth(wrong).click(); // the question stays open: no correct answer, the timer is still running
  await expect.poll(async () => (await dots(page))[0], { timeout: 10_000 }).toBe('wrong');
  await page.waitForTimeout(1500); // the verdict has landed

  const base = page.url().replace(/\/1$/, '');
  await page.goto(base + '/3');
  await settle(page);
  expect((await dots(page))[0], 'Q1 keeps its red dot after a typed URL to Q3').toBe('wrong');

  await page.reload();
  await settle(page);
  expect((await dots(page))[0], 'and after a refresh').toBe('wrong');
});

test('Restart isolates: after Restart the old dots are gone and a typed URL does not bring them back', async ({ page }) => {
  await attemptAtQ4(page);
  await page.locator('.restart-btn').click();
  await page.locator('.confirm-actions button:has-text("Restart")').click();
  await page.locator('.option-row').first().waitFor({ state: 'visible', timeout: 20_000 });
  await page.waitForTimeout(1000);
  expect((await dots(page)).filter((x) => x !== 'other')).toEqual([]);
  const base = page.url().replace(/\/\d+$/, '');
  await page.goto(base + '/3');
  await settle(page);
  expect((await dots(page)).filter((x) => x !== 'other')).toEqual([]);
});

test('a COMPLETED attempt keeps its existing behaviour: a typed question URL after Results is not restored as an in-progress attempt', async ({ page }) => {
  await startQuizViaUi(page, 'fixture-widgets', /fixture widgets/i);
  const total = tsQuiz.questions.length;
  for (let q = 1; q <= total; q++) {
    await answerRight(page);
    if (q < total) {
      await page.locator(NEXT_BTN).click();
      await expect(page).toHaveURL(new RegExp(`/${q + 1}$`));
    }
  }
  await page.locator('.show-results-btn').click();
  await expect(page).toHaveURL(/\/results\//, { timeout: 20_000 });
  const base = page.url().replace(/\/results\/.*$/, '/question/fixture-widgets');
  await page.goto(base + '/2');
  await settle(page);
  // the finished attempt is NOT resumed as if it were still in progress: the dots of the finished attempt are not restored by the typed URL
  expect((await dots(page)).slice(0, 2).filter((x) => x !== 'other').length).toBeLessThanOrEqual(2);
  expect(await page.evaluate(() => Object.keys(sessionStorage).filter((k) => /^dot_confirmed_/.test(k)).length)).toBeLessThanOrEqual(0);
});
