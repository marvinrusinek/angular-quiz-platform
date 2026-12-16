import { test, expect, type Page } from '@playwright/test';

/**
 * TODO #74: activating "Topic Quizzes" (Space, Enter or a click on the mode card, or Browse in the menu) scrolls to the quiz grid AND moves focus to the first rendered
 * Topic Quiz (not the Interview Mode card that opens the grid), so Narrator's cursor follows the page. With no matching quiz the section heading gets focus.
 */

async function open(page: Page, width: number, height: number): Promise<void> {
  await page.setViewportSize({ width, height });
  await page.goto('/quiz');
  await page.locator('.quiz-tile').first().waitFor({ state: 'visible', timeout: 30_000 });
  await page.waitForTimeout(1200);
}

const settle = async (page: Page): Promise<void> => {
  let last = -1;
  for (let i = 0; i < 40; i++) {
    const y = await page.evaluate(() => Math.round(scrollY));
    if (y === last && y > 0) return;
    last = y;
    await page.waitForTimeout(150);
  }
};

const state = (page: Page) =>
  page.evaluate(() => {
    const a = document.activeElement as HTMLElement | null;
    const first = document.querySelector<HTMLElement>('.qd-browse .quiz-tile:not(.interview-tile) .quiz-tile__activate');
    const hb = document.querySelector('.qd-header')!.getBoundingClientRect().bottom;
    const r = a?.getBoundingClientRect();
    return {
      isFirstQuiz: !!a && a === first,
      isHeading: a?.id === 'qd-browse-title',
      label: (a?.getAttribute('aria-label') ?? a?.id ?? a?.tagName ?? '').slice(0, 60),
      inInterviewTile: !!a?.closest('.interview-tile'),
      visibleBelowHeader: !!r && r.top >= hb - 1 && r.bottom <= innerHeight + 1,
      scrolled: scrollY > 0
    };
  });

for (const [name, width, height] of [
  ['desktop', 1350, 900],
  ['tablet', 820, 1000],
  ['phone', 375, 800]
] as const) {
  test.describe(`Topic Quizzes card focus, ${name}`, () => {
    for (const how of ['Space', 'Enter', 'click'] as const) {
      test(`${how} on the "Topic Quizzes" mode card moves focus to the first Topic Quiz, visible below the sticky header`, async ({ page }) => {
        await open(page, width, height);
        const card = page.locator('.dfc__card--topics');
        if (how === 'click') await card.click();
        else {
          await card.focus();
          await page.keyboard.press(how);
        }
        await settle(page);
        const s = await state(page);
        expect(s.scrolled).toBe(true);
        expect(s.isFirstQuiz).toBe(true);
        expect(s.inInterviewTile).toBe(false); // the Interview Mode card is the grid's first tile: it must not be the one
        expect(s.visibleBelowHeader).toBe(true);
      });
    }

    test('Browse in the navigation menu does the same', async ({ page }) => {
      await open(page, width, height);
      await page.locator('.qd-menu__trigger, aqp-quiz-nav-menu button').first().click();
      await page.getByRole('button', { name: /all topic quizzes/i }).first().click();
      await settle(page);
      const s = await state(page);
      expect(s.isFirstQuiz).toBe(true);
      expect(s.visibleBelowHeader).toBe(true);
    });
  });
}

test('the focused first quiz is the first RENDERED one: it follows the search filter', async ({ page }) => {
  await open(page, 1350, 900);
  const names = await page.locator('.qd-browse .quiz-tile:not(.interview-tile) .quiz-tile__activate').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label') ?? ''));
  expect(names.length).toBeGreaterThan(2);
  const wanted = names[2].split('.')[0].trim(); // a quiz that is not first in the list
  await page.getByRole('searchbox').or(page.locator('input[type="search"], .search-input')).first().fill(wanted);
  await page.waitForTimeout(600);
  await page.locator('.dfc__card--topics').click();
  await settle(page);
  const focused = await page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? '');
  expect(focused).toContain(wanted);
});

test('no matching quiz: the section heading takes focus', async ({ page }) => {
  await open(page, 1350, 900);
  await page.getByRole('searchbox').or(page.locator('input[type="search"], .search-input')).first().fill('zzzz-no-such-quiz');
  await page.waitForTimeout(600);
  expect(await page.locator('.qd-browse .quiz-tile:not(.interview-tile)').count()).toBe(0);
  await page.locator('.dfc__card--topics').click();
  await settle(page);
  const s = await state(page);
  expect(s.isHeading).toBe(true);
  expect(await page.locator('#qd-browse-title').getAttribute('tabindex')).toBe('-1'); // programmatically focusable only, never a Tab stop
});

test('reduced motion: the scroll is immediate (not smooth) and focus still moves', async ({ page }) => {
  await open(page, 1350, 900);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.locator('.dfc__card--topics').click();
  await page.waitForTimeout(120); // a smooth scroll would still be under way
  const s = await state(page);
  expect(s.scrolled).toBe(true);
  expect(s.isFirstQuiz).toBe(true);
});

test('the focus outline is the existing one: nothing forced, the tile keeps its 3 px rounded full-card button', async ({ page }) => {
  await open(page, 1350, 900);
  await page.locator('.dfc__card--topics').focus();
  await page.keyboard.press('Enter');
  await settle(page);
  const o = await page.evaluate(() => {
    const a = document.activeElement as HTMLElement;
    const cs = getComputedStyle(a);
    return { radius: cs.borderTopLeftRadius, outlineStyle: cs.outlineStyle, outlineWidth: cs.outlineWidth };
  });
  expect(o.radius).toBe('12px');
  expect(o.outlineStyle).toBe('solid'); // keyboard activation: :focus-visible applies
  expect(o.outlineWidth).toBe('3px');
});

test('Interview Mode card is unaffected: it still opens the interview builder', async ({ page }) => {
  await open(page, 1350, 900);
  await page.locator('.dfc__card--interview').click();
  await expect(page).toHaveURL(/\/interview/);
});
