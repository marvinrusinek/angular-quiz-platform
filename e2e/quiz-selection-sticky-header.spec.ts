import { test, expect, type Page } from '@playwright/test';

/**
 * TODO #65: the Quiz Selection header is native CSS `position: sticky; top: 0`. These tests measure the real browser geometry and drive the keyboard: the header stays at
 * the top while the page scrolls, nothing is hidden under it (WCAG 2.4.11), Browse lands below it, the menu panel stays usable, and on short viewports it scrolls away as before.
 */

const header = (page: Page) => page.locator('.qd-header');

async function open(page: Page, width: number, height: number): Promise<void> {
  await page.setViewportSize({ width, height });
  await page.goto('/quiz');
  await page.locator('.quiz-tile').first().waitFor({ state: 'visible', timeout: 30_000 });
  await page.waitForTimeout(1200); // the entrance animations settle
}

const headerBottom = (page: Page): Promise<number> => page.evaluate(() => document.querySelector('.qd-header')!.getBoundingClientRect().bottom);

for (const [name, width, height] of [
  ['desktop', 1350, 900],
  ['tablet', 820, 1000],
  ['phone', 375, 800]
] as const) {
  test.describe(`sticky header, ${name} ${width}x${height}`, () => {
    test('stays at the top of the viewport while the page scrolls, in the normal flow (no layout shift), still opaque', async ({ page }) => {
      await open(page, width, height);
      const flow = await page.evaluate(() => {
        const h = document.querySelector('.qd-header')!.getBoundingClientRect();
        const hero = document.querySelector('.qd-hero')!.getBoundingClientRect();
        return { top: h.top, height: h.height, heroTop: hero.top };
      });
      expect(flow.top).toBe(0);
      expect(flow.heroTop).toBeGreaterThanOrEqual(flow.height - 1); // the hero starts below the header: the header is in the flow

      for (const y of [400, 1200, 2400]) {
        await page.evaluate((to) => window.scrollTo(0, to), y);
        await page.waitForTimeout(150);
        const m = await page.evaluate(() => ({ top: document.querySelector('.qd-header')!.getBoundingClientRect().top, h: document.querySelector('.qd-header')!.getBoundingClientRect().height, sy: scrollY }));
        expect(m.sy).toBeGreaterThan(0);
        expect(Math.round(m.top)).toBe(0);
        expect(Math.round(m.h)).toBe(Math.round(flow.height)); // the same height: nothing shifted
      }
      const bg = await header(page).evaluate((e) => getComputedStyle(e).backgroundColor);
      expect(bg).not.toMatch(/rgba\(.*, 0\)|transparent/); // opaque: content never shows through
    });

    test('Tab and Shift+Tab never leave a focused control hidden under the header', async ({ page }) => {
      await open(page, width, height);
      const obscured: string[] = [];
      const check = async (): Promise<void> => {
        await page.waitForTimeout(60);
        const r = await page.evaluate(() => {
          const a = document.activeElement as HTMLElement | null;
          if (!a || a === document.body || a.closest('.qd-header')) return null; // the header's own controls are always visible
          const hb = document.querySelector('.qd-header')!.getBoundingClientRect().bottom;
          const b = a.getBoundingClientRect();
          return { label: (a.getAttribute('aria-label') ?? a.className ?? a.tagName).toString().slice(0, 50), top: b.top, bottom: b.bottom, hb };
        });
        if (r && r.bottom > 0 && r.top < r.hb - 1) obscured.push(`${r.label} top=${Math.round(r.top)} headerBottom=${Math.round(r.hb)}`);
      };
      await page.keyboard.press('Tab');
      for (let i = 0; i < 60; i++) {
        await page.keyboard.press('Tab');
        await check();
      }
      for (let i = 0; i < 60; i++) {
        await page.keyboard.press('Shift+Tab');
        await check();
      }
      expect(obscured).toEqual([]);
    });

    test('Browse Quizzes scrolls the grid to just below the header (or, where the section heading and toolbar fill the screen, the first quiz)', async ({ page }) => {
      await open(page, width, height);
      await page.locator('.qd-menu__trigger, aqp-quiz-nav-menu button').first().click();
      await page.getByRole('button', { name: /all topic quizzes/i }).first().click();
      await page.waitForTimeout(1500); // smooth scroll
      const m = await page.evaluate(() => {
        const t = (document.querySelector('.qd-browse') ?? document.querySelector('.quiz-grid'))!.getBoundingClientRect();
        const q = document.querySelector('.qd-browse .quiz-tile:not(.interview-tile)')!.getBoundingClientRect();
        return { top: t.top, qTop: q.top, qBottom: q.bottom, vh: innerHeight, hb: document.querySelector('.qd-header')!.getBoundingClientRect().bottom, sy: scrollY };
      });
      expect(m.sy).toBeGreaterThan(0);
      // TODO #74: the section lands just below the header, unless the first quiz would then be off screen (a phone): the quiz is scrolled to instead. Either way nothing is under the header.
      const sectionJustBelow = m.top >= m.hb - 1 && m.top < m.hb + 130;
      const quizBelowHeader = m.qTop >= m.hb - 1 && m.qBottom <= m.vh + 1;
      expect(sectionJustBelow || quizBelowHeader).toBe(true);
      expect(m.qTop >= m.hb - 1 || m.top >= m.hb - 1).toBe(true);
    });

    test('the menu panel opens in the same place relative to the stuck header as when the page is not scrolled, inside the viewport', async ({ page }) => {
      await open(page, width, height);
      const measure = () =>
        page.evaluate(() => {
          const p = document.querySelector('.qd-menu__panel')!.getBoundingClientRect();
          return { offset: p.top - document.querySelector('.qd-header')!.getBoundingClientRect().top, bottom: p.bottom, top: p.top, vh: innerHeight };
        });
      const trigger = page.locator('.qd-menu__trigger, aqp-quiz-nav-menu button').first();
      await trigger.click();
      await expect(page.locator('.qd-menu__panel')).toBeVisible();
      const atTop = await measure();
      await page.keyboard.press('Escape');
      await expect(page.locator('.qd-menu__panel')).toBeHidden();

      await page.evaluate(() => window.scrollTo(0, 1500));
      await page.waitForTimeout(200);
      await trigger.click();
      await expect(page.locator('.qd-menu__panel')).toBeVisible();
      const stuck = await measure();
      expect(Math.abs(stuck.offset - atTop.offset)).toBeLessThan(1.5); // attached to the header exactly as before
      expect(stuck.top).toBeGreaterThanOrEqual(0);
      expect(stuck.bottom).toBeLessThanOrEqual(stuck.vh + 1);
    });
  });
}

test('with the "Thanks for supporting" line shown (taller header) focus is still not obscured', async ({ page, context }) => {
  await open(page, 375, 800);
  const popup = context.waitForEvent('page', { timeout: 4000 }).catch(() => null);
  await page.locator('.qd-star').click();
  (await popup)?.close().catch(() => undefined);
  await expect(page.locator('.qd-star-thanks')).not.toBeEmpty();
  await page.evaluate(() => window.scrollTo(0, 1200));
  const grew = await headerBottom(page);
  for (let i = 0; i < 40; i++) await page.keyboard.press('Shift+Tab');
  await page.waitForTimeout(150);
  const r = await page.evaluate(() => {
    const a = document.activeElement as HTMLElement;
    return { inHeader: !!a.closest('.qd-header'), top: a.getBoundingClientRect().top, hb: document.querySelector('.qd-header')!.getBoundingClientRect().bottom };
  });
  expect(grew).toBeGreaterThan(100); // the taller header (95 px + the 22 px line)
  if (!r.inHeader) expect(r.top).toBeGreaterThanOrEqual(r.hb - 1);
});

test('short viewports (520 px or less high): the header is not sticky and scrolls away as before', async ({ page }) => {
  await open(page, 740, 360);
  expect(await header(page).evaluate((e) => getComputedStyle(e).position)).toBe('relative');
  await page.evaluate(() => window.scrollTo(0, 900));
  await page.waitForTimeout(150);
  expect(await page.evaluate(() => document.querySelector('.qd-header')!.getBoundingClientRect().bottom)).toBeLessThan(0);
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollPaddingTop)).toMatch(/^0(px)?$/);
});

test('the existing bottom scroll-padding for the chevron is kept, with the responsive top padding', async ({ page }) => {
  await open(page, 1350, 900);
  const pad = await page.evaluate(() => ({ t: getComputedStyle(document.documentElement).scrollPaddingTop, b: getComputedStyle(document.documentElement).scrollPaddingBottom }));
  expect(pad).toEqual({ t: '100px', b: '88px' });
  await page.setViewportSize({ width: 375, height: 800 });
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollPaddingTop)).toBe('120px');
});

test('light and dark: the sticky header keeps its theme background', async ({ page }) => {
  await open(page, 1350, 900);
  const light = await header(page).evaluate((e) => getComputedStyle(e).backgroundColor);
  await page.locator('.selection-theme-toggle button').click();
  await page.waitForTimeout(500);
  await page.evaluate(() => window.scrollTo(0, 1000));
  const dark = await header(page).evaluate((e) => ({ bg: getComputedStyle(e).backgroundColor, top: e.getBoundingClientRect().top }));
  expect(dark.top).toBe(0);
  expect(dark.bg).not.toBe(light);
});
