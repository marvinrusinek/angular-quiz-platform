import { test, expect, Page } from '@playwright/test';
import { clickSettledTile } from './helpers';

/**
 * THE REGRESSION: every quiz tile's clickable surface was a plain
 * `<div class="quiz-tile" (click)="onSelect(...)">` — no `tabindex`, `role`,
 * or keydown handler, so a keyboard-only or screen-reader user could not
 * reach or activate it at all (mouse/touch worked; Tab skipped straight
 * over every tile).
 *
 * Fixed with a real `<button type="button" class="quiz-tile__activate">`
 * overlaid across the same clickable area, so native browser semantics (Tab
 * reachability, Enter/Space activation) apply for free — no custom keydown
 * handling was added or is needed.
 */

const TILE = '.quiz-tile:not(.interview-tile)';
const ACTIVATE_BTN = '.quiz-tile__activate';

/** Tab forward until the target selector is the focused element, or fail. */
async function tabUntilFocused(page: Page, selector: string, maxPresses = 40): Promise<void> {
  for (let i = 0; i < maxPresses; i++) {
    const isFocused = await page.evaluate((sel) => {
      const active = document.activeElement;
      return !!active && !!document.querySelector(sel) && active === document.querySelector(sel);
    }, selector);
    if (isFocused) return;
    await page.keyboard.press('Tab');
  }
  throw new Error(`Could not reach ${selector} via Tab within ${maxPresses} presses`);
}

test.describe('Quiz Selection tile — keyboard accessibility', () => {
  test('a tile is reachable via Tab, shows a visible focus indicator, and Enter activates it (same destination as a mouse click)', async ({ page }) => {
    await page.goto('/select');
    await page.locator(TILE).first().waitFor({ state: 'visible', timeout: 30_000 });

    const button = page.locator(TILE).first().locator(ACTIVATE_BTN);
    await expect(button).toHaveCount(1);

    await tabUntilFocused(page, `${TILE} ${ACTIVATE_BTN}`);
    await expect(button).toBeFocused();

    // Visible focus indicator: an outline actually painted, not "none".
    const outlineStyle = await button.evaluate((el) => getComputedStyle(el).outlineStyle);
    expect(outlineStyle).not.toBe('none');

    await page.keyboard.press('Enter');
    // The same destination onSelect() always routes to for a not-started
    // quiz: /intro/<quizId> (or /results/<quizId> if already completed) —
    // either way, activation must navigate away from /select.
    await page.waitForURL(/\/(intro|results)\//, { timeout: 15_000 });
  });

  test('Space also activates the tile button (native <button> semantics, no custom handler needed)', async ({ page }) => {
    await page.goto('/select');
    await page.locator(TILE).first().waitFor({ state: 'visible', timeout: 30_000 });

    const button = page.locator(TILE).first().locator(ACTIVATE_BTN);
    await tabUntilFocused(page, `${TILE} ${ACTIVATE_BTN}`);
    await expect(button).toBeFocused();

    await page.keyboard.press('Space');
    await page.waitForURL(/\/(intro|results)\//, { timeout: 15_000 });
  });

  test('ordinary mouse click on the tile still selects it (unchanged behavior)', async ({ page }) => {
    await page.goto('/select');
    await page.locator(TILE).first().waitFor({ state: 'visible', timeout: 30_000 });

    await page.locator(TILE).first().click();
    await page.waitForURL(/\/(intro|results)\//, { timeout: 15_000 });
  });

  test('the status-icon link (when present) stays independently focusable and clickable, not swallowed by the tile button', async ({ page }) => {
    await page.goto('/select');
    await page.locator(TILE).first().waitFor({ state: 'visible', timeout: 30_000 });

    const statusLink = page.locator(`${TILE} .status-icon a`).first();
    if (await statusLink.count() === 0) {
      // No quiz has a known status in a fresh session — nothing to verify.
      return;
    }
    await expect(statusLink).toBeVisible();
    // Independently reachable/clickable — not covered by the full-tile button.
    await statusLink.click();
    await page.waitForURL(/\/(intro|results)\//, { timeout: 15_000 });
  });
  test('after a REAL completion the tile shows one check, only the Completed badge links to Results, and the Results page renders', async ({ page }) => {
    await page.goto('/select');
    const tile = page.locator(TILE).first();
    await tile.waitFor({ state: 'visible', timeout: 30_000 });

    // Finish the quiz for real: Start, answer every question, Show Results (any pick lets the player move on).
    await clickSettledTile(tile);
    await page.locator('.start-btn').click();
    await page.locator('.option-row').first().waitFor({ state: 'visible', timeout: 30_000 });
    for (let i = 0; i < 40; i++) {
      await page.locator('.option-row').first().click();
      const results = page.locator('.show-results-btn');
      await page.waitForTimeout(800);
      if ((await results.count()) > 0 && (await results.isEnabled())) {
        await results.click();
        break;
      }
      await page.locator('.nav-btn[aria-label="Next Question"]').click();
    }
    await expect(page).toHaveURL(/\/quiz\/results\//, { timeout: 15_000 });

    // Back on Quiz Selection (same tab session, so the stored result is available).
    await page.getByTitle('select quiz').click();
    // The completed tile is found by its state, and its title is read from it now: the title shown before the quiz catalog metadata
    // arrives is not always the one shown after, so a title read at the start is not a stable key.
    const done = page.locator(TILE + '.completed');
    await done.waitFor({ state: 'visible', timeout: 30_000 });
    await expect(done).toHaveCount(1);
    const title = ((await done.locator('.quiz-title').textContent()) ?? '').trim();

    // exactly one check, no corner Results link beside the footer badge
    const checks = (await done.locator('mat-icon').allTextContents()).map((t) => t.trim());
    expect(checks.filter((t) => t === 'done' || t === 'check_circle')).toEqual(['check_circle']);
    await expect(done.locator('.status-icon a')).toHaveCount(0);

    // ONLY the badge is the link: real anchor, descriptive name, no aria-hidden ancestor, much narrower than the progress block
    const link = done.locator('aqp-quiz-card-progress a.quiz-card-progress__link');
    await expect(link).toHaveCount(1);
    await expect(link).toHaveAttribute('aria-label', 'Completed — View Results, ' + title);
    await expect(link).toHaveAttribute('href', /\/results\//);
    expect(await link.evaluate((a) => { for (let n: Element | null = a; n; n = n.parentElement) if (n.getAttribute('aria-hidden') === 'true') return true; return false; })).toBe(false);
    const linkBox = (await link.boundingBox())!;
    const blockBox = (await done.locator('aqp-quiz-card-progress').boundingBox())!;
    expect(linkBox.width).toBeLessThan(blockBox.width * 0.6);

    // the best-score text and the bar are NOT part of the link (checked structurally above and by the narrow link width)
    await expect(link.locator('.quiz-card-progress__score')).toHaveCount(0);

    // keyboard-focusable; activating it renders the actual Results page (not the Introduction)
    await link.focus();
    await expect(link).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/quiz\/results\//, { timeout: 15_000 });
    await expect(page.getByRole('heading', { level: 1, name: 'Results' })).toBeVisible({ timeout: 15_000 });
  });

  test('an incomplete tile shows no check and no completed link', async ({ page }) => {
    await page.goto('/select');
    await page.locator(TILE).first().waitFor({ state: 'visible', timeout: 30_000 });
    const open = page.locator(TILE + ':not(.completed)').first();
    await expect(open.locator('a.quiz-card-completed-link')).toHaveCount(0);
    const checks = (await open.locator('mat-icon').allTextContents()).map((t) => t.trim());
    expect(checks.filter((t) => t === 'done' || t === 'check_circle')).toEqual([]);
  });
});
