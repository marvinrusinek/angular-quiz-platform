import { test, expect, Page } from '@playwright/test';

/**
 * Interview Report: the "Performance by Topic" headings must not overlap on narrow screens.
 *
 * The table is a CSS grid whose five numeric columns are only ~35-80px wide on a phone, while their uppercase headings are
 * 62-92px of text: horizontal headings ran into each other. Below 700px they are rotated (full words kept). This drives a REAL
 * finalized Interview to the report, then measures the rendered headings at the common phone widths (a layout property that
 * jsdom cannot check).
 */

const RESULTS_URL = /\/interview\/results\/[^/?#]+/;
const REPORT_URL = /\/interview\/report\/[^/?#]+/;
const SESSION_URL = /\/interview\/session\/[^/?#]+/;

async function openReportWithTopics(page: Page): Promise<void> {
  await page.goto('/interview');
  await page.locator('.chip:has-text("Beginner")').first().click();
  const boxes = page.locator('.topic-check input[type="checkbox"]');
  await expect(boxes.first()).toBeVisible();
  await page.locator('.topics-toolbar button:has-text("Select All")').click();
  await page.locator('.chip--button:has-text("10")').first().click();
  await page.locator('.start-interview-btn').click();
  await page.waitForURL(SESSION_URL);
  for (let i = 1; i <= 10; i++) {
    const option = page.locator('.io-option').first();
    await option.click();
    await expect(option).toHaveClass(/io-selected/);
    if (i < 10) {
      await page.locator('.pg-next').first().click();
      await expect(page.locator('.interview-progress')).toContainText(`Question ${i + 1}`);
    }
  }
  await page.locator('.show-results-btn').click();
  await page.locator('button:has-text("Submit Assessment")').last().click();
  await page.waitForURL(RESULTS_URL);
  await page.getByRole('link', { name: 'Export Report' }).click();
  await expect(page).toHaveURL(REPORT_URL);
  await expect(page.locator('.rp-topics__row').first()).toBeVisible();
}

/** Measures the rendered heading row and one data row (all numbers are CSS px). */
const measure = (): {
  overlaps: string[];
  spill: string[];
  pageOverflowX: number;
  writingMode: string;
  dataOutsideCell: string[];
} => {
  const head = document.querySelector('.rp-topics__head') as HTMLElement;
  const textBox = (el: Element): { l: number; r: number; t: number; b: number } => {
    const range = document.createRange();
    range.selectNodeContents(el);
    const rects = Array.from(range.getClientRects()).filter((r) => r.width > 0 && r.height > 0);
    return {
      l: Math.min(...rects.map((r) => r.left)),
      r: Math.max(...rects.map((r) => r.right)),
      t: Math.min(...rects.map((r) => r.top)),
      b: Math.max(...rects.map((r) => r.bottom))
    };
  };
  const heads = Array.from(head.children).map((el) => ({
    name: (el.textContent ?? '').trim(),
    cell: el.getBoundingClientRect(),
    text: textBox(el)
  }));
  const overlaps: string[] = [];
  for (let i = 0; i < heads.length - 1; i++) {
    const a = heads[i].text;
    const b = heads[i + 1].text;
    const horizontally = a.r > b.l + 0.5 && b.r > a.l + 0.5;
    const vertically = a.t < b.b - 0.5 && b.t < a.b - 0.5;
    if (horizontally && vertically) overlaps.push(`${heads[i].name} / ${heads[i + 1].name}`);
  }
  const spill = heads
    .filter((h) => h.text.l < h.cell.left - 1 || h.text.r > h.cell.right + 1)
    .map((h) => h.name);
  const row = document.querySelector('.rp-topics__row') as HTMLElement;
  const dataOutsideCell = Array.from(row.children)
    .filter((cell) => {
      const visible = cell.querySelector('[data-intro-visible]');
      if (!visible) return false;
      const t = textBox(visible);
      const c = cell.getBoundingClientRect();
      return t.l < c.left - 1 || t.r > c.right + 1;
    })
    .map((cell) => (cell.textContent ?? '').trim().slice(0, 12));
  return {
    overlaps,
    spill,
    pageOverflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    writingMode: getComputedStyle(head.children[1]).writingMode,
    dataOutsideCell
  };
};

test.describe('Interview Report: Performance by Topic on narrow screens', () => {
  test('the headings never overlap and the page never scrolls sideways at phone widths; desktop keeps horizontal headings', async ({ page }) => {
    test.setTimeout(180_000);
    await openReportWithTopics(page);

    for (const width of [320, 360, 390, 412]) {
      await page.setViewportSize({ width, height: 900 });
      const m = await page.evaluate(measure);
      expect(m.overlaps, `headings overlap at ${width}px`).toEqual([]);
      expect(m.spill, `heading text outside its column at ${width}px`).toEqual([]);
      expect(m.dataOutsideCell, `a data cell's text outside its column at ${width}px`).toEqual([]);
      expect(m.pageOverflowX, `page scrolls sideways at ${width}px`).toBeLessThanOrEqual(0);
      expect(m.writingMode).toBe('vertical-rl');
    }

    // the breakpoint: rotated at 700px, still the original horizontal headings just above it and on desktop
    await page.setViewportSize({ width: 700, height: 900 });
    expect((await page.evaluate(measure)).writingMode).toBe('vertical-rl');
    for (const width of [701, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      const m = await page.evaluate(measure);
      expect(m.writingMode, `headings stay horizontal at ${width}px`).toBe('horizontal-tb');
      expect(m.overlaps).toEqual([]);
      expect(m.pageOverflowX).toBeLessThanOrEqual(0);
    }
  });
});
