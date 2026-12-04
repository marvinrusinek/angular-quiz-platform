import { test, expect, Page } from '@playwright/test';

/**
 * Navigation in Interview Mode is never gated by a question's answer status.
 *
 * Next (the paginator button AND the ArrowRight key), Previous, the numbered buttons and the "…" gaps all work whether a question is
 * answered, unanswered, skipped, marked, visited or not. The ONLY thing that blocks navigation is the save gate: while the current
 * question's answer is being written (or its write failed), leaving it would strand the answer.
 */

const NEXT = '.pg-next';
const PREV = '.pg-prev';
const OPTION = '.io-input';
const PROGRESS = '.interview-progress';

async function configureAndStart(page: Page, difficulty = 'Beginner', count = '10') {
  await page.goto('/interview');
  await page.locator(`.chip:has-text("${difficulty}")`).first().click();
  const boxes = page.locator('.topic-check input[type="checkbox"]');
  await expect(boxes.first()).toBeVisible();
  // Use the builder's own Select All rather than ticking each box: choosing a
  // difficulty re-renders the topic list, so a loop over a captured count can
  // click an element that has just been replaced.
  await page.locator('.topics-toolbar button:has-text("Select All")').click();
  await expect(boxes.first()).toBeChecked();
  await page.locator(`.chip--button:has-text("${count}")`).first().click();
  await page.locator('.start-interview-btn').click();
  // The session route carries the backend session id.
  await page.waitForURL(/\/interview\/session\/[^/?#]+/);
  await expect(page.locator('.interview-question-box')).toBeVisible();
}

/** Arrow keys only navigate when focus is OUTSIDE a form control. */
async function pressArrow(page: Page, key: 'ArrowRight' | 'ArrowLeft') {
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press(key);
  await page.waitForTimeout(400);
}

const position = (page: Page) =>
  page.locator(PROGRESS).textContent().then((t) => (t ?? '').replace(/\s+/g, ' ').trim());

test.describe('Interview Mode — navigation is never gated by answer status', () => {
  test('1. Next and ArrowRight work on an untouched, unanswered question', async ({ page }) => {
    await configureAndStart(page);
    await expect(page.locator(NEXT)).toBeEnabled();

    await pressArrow(page, 'ArrowRight');
    await expect(page.locator(PROGRESS)).toContainText('Question 2');

    await page.locator(NEXT).click();
    await expect(page.locator(PROGRESS)).toContainText('Question 3');
  });

  test('2. answering a question does not change what navigation allows', async ({ page }) => {
    await configureAndStart(page);
    await page.locator(OPTION).first().check({ force: true });
    // Wait until the answer has actually been saved (the paginator marks the question answered): while a save is in flight, every
    // navigation path is deliberately blocked so the answer cannot be stranded. Next is no longer disabled by "unanswered", so
    // toBeEnabled alone would pass before the save even starts.
    await expect(page.getByRole('button', { name: /^Go to question 1, answered/ })).toBeVisible();
    await expect(page.locator(NEXT)).toBeEnabled();
    await pressArrow(page, 'ArrowRight');
    await expect(page.locator(PROGRESS)).toContainText('Question 2');
  });

  test('3. a skipped (unanswered) question stays reachable: repeated non-sequential navigation', async ({ page }) => {
    await configureAndStart(page);
    const go = async (n: number) => {
      await page.getByRole('button', { name: new RegExp(`^Go to question ${n},`) }).click();
      await expect(page.locator(PROGRESS)).toContainText(`Question ${n}`);
    };
    // answer Q1, skip Q2 by jumping to Q3, then bounce around
    await page.locator(OPTION).first().check({ force: true });
    await go(3);
    await go(1);
    await go(2); // the skipped question
    await go(3);
    await go(1);
    await go(2);
    await expect(page.locator(NEXT)).toBeEnabled();
    await expect(page.locator(PREV)).toBeEnabled();
  });

  test('4. every question is reachable directly: a "…" gap is a button that lists the hidden questions', async ({ page }) => {
    await configureAndStart(page);
    const gap = page.locator('.pg-ellipsis').first();
    await expect(gap).toBeEnabled();
    await gap.click();
    // every one of the 10 questions is now a numbered button, and any of them can be picked
    await expect(page.locator('.pg-page')).toHaveCount(10);
    await page.getByRole('button', { name: /^Go to question 6,/ }).click();
    await expect(page.locator(PROGRESS)).toContainText('Question 6');
  });

  test('5. direct jumps to the last and first page work without answering anything', async ({ page }) => {
    await configureAndStart(page);
    const lastPage = page.locator('.pg-page').last();
    await expect(lastPage).toBeEnabled();
    await lastPage.click();
    await expect(page.locator(PROGRESS)).toContainText('Question 10');
    await page.locator('.pg-page').first().click();
    await expect(page.locator(PROGRESS)).toContainText('Question 1');
  });

  test('6. Previous and ArrowLeft stay available', async ({ page }) => {
    await configureAndStart(page);
    await page.getByRole('button', { name: /^Go to question 3,/ }).click();
    await expect(page.locator(PROGRESS)).toContainText('Question 3');
    await expect(page.locator(PREV)).toBeEnabled();
    await page.locator(PREV).click();
    await expect(page.locator(PROGRESS)).toContainText('Question 2');
    await pressArrow(page, 'ArrowLeft');
    await expect(page.locator(PROGRESS)).toContainText('Question 1');
  });
});
