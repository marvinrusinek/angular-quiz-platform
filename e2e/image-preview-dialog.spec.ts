import { test, expect, type Page, type Locator } from '@playwright/test';

/**
 * TODO #19: the image preview dialog opened by the thumbnail button on every Quiz Selection tile.
 * Covers opening, the original image, zooming (presets, fit, actual size, custom size), closing (button, Escape, backdrop), the focus trap and focus
 * restoration, reduced motion, and that the tile's own navigation is unaffected. Narrator behaviour is verified by hand.
 */
const TILE = '.quiz-tile:not(.interview-tile)';

async function openSelection(page: Page, theme: 'light' | 'dark' = 'light'): Promise<Locator> {
  await page.addInitScript((t) => {
    try {
      localStorage.setItem('quiz-app-theme', t);
    } catch {
      /* private mode */
    }
  }, theme);
  await page.goto('/quiz');
  // The tile list is re-rendered once the quiz catalog / metadata responses arrive (the first tile is then a different element, and a trigger
  // captured earlier is detached, so focus cannot return to it). Let that settle before the first tile is used.
  await page.waitForLoadState('networkidle');
  const tile = page.locator(TILE).first();
  await tile.waitFor({ state: 'visible', timeout: 30_000 });
  return tile;
}

const dialog = (page: Page) => page.locator('mat-dialog-container');
const layerWidth = (page: Page) => page.locator('.ipd__layer').evaluate((e) => Math.round(e.getBoundingClientRect().width));

async function open(page: Page, tile: Locator): Promise<void> {
  await tile.locator('.quiz-tile__zoom').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('aqp-image-preview-dialog')).toBeVisible();
  // the image has loaded and been measured once the zoom dropdown is enabled
  await expect(page.getByTestId('zoom-select')).toBeEnabled({ timeout: 15_000 });
  await expect(page.locator('aqp-image-preview-dialog')).toHaveCSS('opacity', '1'); // the entrance has finished
}

test.describe('Quiz tile image preview dialog', () => {
  test('the whole thumbnail is one native, named button with a zoom-in cursor and no magnifier icon', async ({ page }) => {
    const tile = await openSelection(page);
    await tile.scrollIntoViewIfNeeded();
    const button = tile.locator('.quiz-tile__zoom');
    await expect(page.locator(`${TILE} .quiz-tile__zoom`)).toHaveCount(await page.locator(TILE).count());
    await expect(button).toHaveAttribute('aria-label', /^Enlarge .+ image$/);
    expect(await button.evaluate((b) => b.tagName)).toBe('BUTTON');
    await expect(tile.locator('.quiz-tile__zoom mat-icon')).toHaveCount(0);
    // the button IS the thumbnail: same box (the Narrator and focus rectangle), nothing smaller
    const media = (await tile.locator('.quiz-tile__media').boundingBox())!;
    const box = (await button.boundingBox())!;
    expect([Math.round(box.x), Math.round(box.y), Math.round(box.width), Math.round(box.height)]).toEqual([Math.round(media.x), Math.round(media.y), Math.round(media.width), Math.round(media.height)]);
    // the zoom-in cursor over the whole image, the pointer cursor over the rest of the tile
    const cursorAt = (x: number, y: number) => page.evaluate(([px, py]) => getComputedStyle(document.elementFromPoint(px, py)!).cursor, [x, y]);
    for (const [fx, fy] of [[0.04, 0.04], [0.5, 0.5], [0.96, 0.96], [0.96, 0.04]]) {
      expect(await cursorAt(media.x + media.width * fx, media.y + media.height * fy)).toBe('zoom-in');
    }
    const tileBox = (await tile.boundingBox())!;
    expect(await cursorAt(tileBox.x + tileBox.width - 60, tileBox.y + tileBox.height / 2)).toBe('pointer');
    // a visible keyboard focus ring around the thumbnail
    await button.focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await expect(button).toBeFocused();
    expect(await button.evaluate((b) => getComputedStyle(b).outlineStyle)).toBe('solid');
  });

  test('Enter and Space on the focused image button open the preview, and focus returns to it', async ({ page }) => {
    const tile = await openSelection(page);
    const button = tile.locator('.quiz-tile__zoom');
    for (const key of ['Enter', 'Space']) {
      await button.focus();
      await page.keyboard.press(key);
      await expect(page.locator('aqp-image-preview-dialog')).toBeVisible();
      await expect(page.getByTestId('zoom-select')).toBeEnabled({ timeout: 15_000 });
      await page.keyboard.press('Escape');
      await expect(page.locator('aqp-image-preview-dialog')).toHaveCount(0);
      await expect(button).toBeFocused();
    }
  });

  test('clicking anywhere on the thumbnail opens the preview, the rest of the tile keeps the pointer cursor, and nothing navigates', async ({ page }) => {
    const tile = await openSelection(page);
    await tile.scrollIntoViewIfNeeded();
    const url = page.url();
    const media = (await tile.locator('.quiz-tile__media').boundingBox())!;
    const tileBox = (await tile.boundingBox())!;
    const cursorAt = (x: number, y: number) =>
      page.evaluate(([px, py]) => getComputedStyle(document.elementFromPoint(px, py)!).cursor, [x, y]);

    expect(await cursorAt(media.x + 10, media.y + 10)).toBe('zoom-in'); // top-left of the thumbnail
    expect(await cursorAt(media.x + media.width / 2, media.y + media.height / 2)).toBe('zoom-in'); // its middle
    expect(await cursorAt(tileBox.x + tileBox.width - 60, tileBox.y + tileBox.height / 2)).toBe('pointer'); // the rest of the tile

    // clicking the thumbnail opens the dialog; focus returns to the image button
    await page.mouse.click(media.x + 12, media.y + 12);
    await expect(page.locator('aqp-image-preview-dialog')).toBeVisible();
    await expect(page.getByTestId('zoom-select')).toBeEnabled({ timeout: 15_000 });
    expect(page.url()).toBe(url);
    await page.keyboard.press('Escape');
    await expect(page.locator('aqp-image-preview-dialog')).toHaveCount(0);
    await expect(tile.locator('.quiz-tile__zoom')).toBeFocused();

    // exactly two controls: the full-card button and the image button
    const stops = await tile.evaluate((t) => [...t.querySelectorAll('a[href],button,input,select,[tabindex]')].filter((e) => e.getAttribute('tabindex') !== '-1').length);
    expect(stops).toBe(2);
    // and the tile's own button still reaches the Introduction away from the thumbnail
    await page.mouse.click(tileBox.x + tileBox.width - 60, tileBox.y + tileBox.height / 2);
    await expect(page).toHaveURL(/\/quiz\/intro\//, { timeout: 30_000 });
  });

  test('opens a modal named by the quiz title, focused on the title, on the ORIGINAL image, without navigating', async ({ page }) => {
    const tile = await openSelection(page);
    const url = page.url();
    const label = (await tile.locator('.quiz-tile__zoom').getAttribute('aria-label')) ?? '';
    const title = label.replace(/^Enlarge /, '').replace(/ image$/, '');
    await open(page, tile);

    await expect(dialog(page)).toHaveAttribute('role', 'dialog');
    const heading = page.locator('.ipd__title');
    await expect(heading).toContainText(title);
    await expect(dialog(page)).toHaveAttribute('aria-labelledby', (await heading.getAttribute('id')) ?? '');
    await expect(heading).toBeFocused(); // MatDialog autoFocus: first-heading
    await expect(heading).toHaveAttribute('tabindex', '-1');
    expect(page.url()).toBe(url); // the image button never navigates to the Introduction

    const src = (await page.locator('.ipd__image').getAttribute('src')) ?? '';
    expect(src).not.toContain('/thumbs/'); // the full-resolution file, not an optimized thumbnail
    await expect(page.locator('.cdk-overlay-backdrop.image-preview-backdrop')).toBeVisible();
    await expect(page.getByTestId('native-size')).toContainText(/^Original \d+ × \d+ px$/);
  });

  test('zoom: presets, step buttons, Fit, Actual size, Reset and limits', async ({ page }) => {
    const tile = await openSelection(page);
    await open(page, tile);
    const select = page.getByTestId('zoom-select');
    const native = await page.locator('.ipd__image').evaluate((i: HTMLImageElement) => i.naturalWidth);

    await expect(select.locator('option:checked')).toHaveText(/^Fit \(\d+%\)$/);
    await expect(page.getByRole('button', { name: 'Reset zoom' })).toBeDisabled();

    await select.selectOption('200');
    await expect.poll(() => layerWidth(page)).toBe(native * 2);
    await expect(select.locator('option:checked')).toHaveText('200%');

    await page.getByRole('button', { name: 'Zoom in' }).click(); // 300 %
    await expect(select.locator('option:checked')).toHaveText('300%');
    await select.selectOption('800');
    await expect(page.getByRole('button', { name: 'Zoom in' })).toBeDisabled();
    await expect.poll(() => layerWidth(page)).toBe(native * 8);

    await page.getByRole('button', { name: 'Zoom out' }).click(); // 600 %
    await expect(select.locator('option:checked')).toHaveText('600%');

    await page.getByRole('button', { name: /^Actual size/ }).click();
    await expect(select.locator('option:checked')).toHaveText('100%');
    await expect.poll(() => layerWidth(page)).toBe(native);

    await page.getByRole('button', { name: 'Fit to window' }).click();
    await expect(select.locator('option:checked')).toHaveText(/^Fit \(\d+%\)$/);
    await page.getByRole('button', { name: 'Zoom in' }).click();
    await page.getByRole('button', { name: 'Reset zoom' }).click();
    await expect(select.locator('option:checked')).toHaveText(/^Fit \(\d+%\)$/);

    await select.selectOption('25');
    await expect(page.getByRole('button', { name: 'Zoom out' })).toBeDisabled();
  });

  test('a zoomed image scrolls and drags inside the viewport; the header and toolbar stay put', async ({ page }) => {
    const tile = await openSelection(page);
    await open(page, tile);
    await page.getByTestId('zoom-select').selectOption('800');
    const viewport = page.locator('.ipd__viewport');
    await expect.poll(() => viewport.evaluate((e) => e.scrollWidth > e.clientWidth)).toBe(true);
    const headerBefore = await page.locator('.ipd__header').boundingBox();
    const toolbarBefore = await page.locator('.ipd__toolbar').boundingBox();

    const before = await viewport.evaluate((e) => [e.scrollLeft, e.scrollTop]);
    const box = (await viewport.boundingBox())!;
    await page.mouse.move(box.x + 200, box.y + 200);
    await page.mouse.down();
    await page.mouse.move(box.x + 120, box.y + 140, { steps: 4 });
    await page.mouse.up();
    const after = await viewport.evaluate((e) => [e.scrollLeft, e.scrollTop]);
    expect(after[0]).toBeGreaterThan(before[0]); // dragging left moves the view right
    expect(after[1]).toBeGreaterThan(before[1]);
    expect(await page.locator('.ipd__header').boundingBox()).toEqual(headerBefore);
    expect(await page.locator('.ipd__toolbar').boundingBox()).toEqual(toolbarBefore);
    // the image never overflows the dialog
    const dialogBox = (await page.locator('.ipd').boundingBox())!;
    expect(dialogBox.width).toBeLessThanOrEqual(page.viewportSize()!.width);
    expect(dialogBox.height).toBeLessThanOrEqual(page.viewportSize()!.height);
  });

  test('custom width keeps the aspect ratio and stays in step with the dropdown; invalid sizes are rejected', async ({ page }) => {
    const tile = await openSelection(page);
    await open(page, tile);
    const width = page.getByTestId('width-input');
    const height = page.getByTestId('height-input');
    const native = await page.locator('.ipd__image').evaluate((i: HTMLImageElement) => [i.naturalWidth, i.naturalHeight]);

    await width.fill(String(native[0] * 2));
    await width.press('Enter');
    await expect(height).toHaveValue(String(native[1] * 2));
    await expect(page.getByTestId('zoom-select').locator('option:checked')).toHaveText('200%');

    await height.fill('999999');
    await height.press('Enter');
    await expect(page.getByTestId('dimension-error')).toContainText('Enter a whole height between');
    await expect(height).toHaveValue(String(native[1] * 2)); // reverted
  });

  test('Escape, the close button and the backdrop each close it, and focus returns to the image button that opened it', async ({ page }) => {
    const tile = await openSelection(page);
    const button = tile.locator('.quiz-tile__zoom');
    const closers: Array<(p: Page) => Promise<void>> = [
      (p) => p.keyboard.press('Escape'),
      (p) => p.getByRole('button', { name: /^Close .* image preview$/ }).click(),
      (p) => p.mouse.click(4, 4) // the backdrop, outside the dialog
    ];
    for (const close of closers) {
      await open(page, tile);
      await close(page);
      await expect(page.locator('aqp-image-preview-dialog')).toHaveCount(0); // after the GSAP exit
      await expect(button).toBeFocused();
    }
  });

  test('keeps focus inside the dialog while it is open (Tab and Shift+Tab never reach the page behind)', async ({ page }) => {
    const tile = await openSelection(page);
    await open(page, tile);
    const inside = () => page.evaluate(() => !!document.activeElement?.closest('mat-dialog-container'));
    for (let i = 0; i < 14; i++) {
      await page.keyboard.press('Tab');
      expect(await inside()).toBe(true);
    }
    for (let i = 0; i < 14; i++) {
      await page.keyboard.press('Shift+Tab');
      expect(await inside()).toBe(true);
    }
    // the title is not a Tab stop: the first Tab from it goes to the close button
    await page.keyboard.press('Escape');
    await expect(page.locator('aqp-image-preview-dialog')).toHaveCount(0); // the exit animation has finished
    await open(page, tile);
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: /^Close .* image preview$/ })).toBeFocused();
  });

  test('the tile\'s own button still opens the Introduction, and the image button is not inside it', async ({ page }) => {
    await openSelection(page);
    // the quiz the other specs activate; a tile the progression gate leaves locked would not open its Introduction whatever the image button does
    const tile = page.locator('.quiz-tile').filter({ hasText: /fixture doohickeys/i }).first();
    await tile.scrollIntoViewIfNeeded();
    expect(await tile.locator('.quiz-tile__activate .quiz-tile__zoom').count()).toBe(0);
    await tile.click(); // the tile itself, not the image button
    await expect(page).toHaveURL(/\/quiz\/intro\/fixture-doohickeys/, { timeout: 30_000 });
  });

  test('dark theme: the page behind is dimmed and the dialog is themed', async ({ page }) => {
    const tile = await openSelection(page, 'dark');
    await open(page, tile);
    const scrim = await page.locator('.cdk-overlay-backdrop').evaluate((e) => getComputedStyle(e).backgroundColor);
    expect(scrim).not.toBe('rgba(0, 0, 0, 0)');
    const bg = await page.locator('.ipd').evaluate((e) => getComputedStyle(e).backgroundColor);
    expect(bg).not.toBe('rgb(255, 255, 255)');
  });

  test('reduced motion: opens and closes at once, still restoring focus', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const tile = await openSelection(page);
    await open(page, tile);
    await expect(page.locator('aqp-image-preview-dialog')).toHaveCSS('opacity', '1');
    await page.getByTestId('zoom-select').selectOption('200');
    await expect(page.locator('.ipd__layer')).toHaveCSS('transform', 'none');
    await page.keyboard.press('Escape');
    await expect(page.locator('aqp-image-preview-dialog')).toHaveCount(0);
    await expect(tile.locator('.quiz-tile__zoom')).toBeFocused();
  });
});

test.describe('Quiz tile image preview dialog on a touch device', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

  test('tapping the thumbnail opens the dialog without navigating', async ({ page }) => {
    const tile = await openSelection(page, 'dark');
    const url = page.url();
    const button = tile.locator('.quiz-tile__zoom');
    await button.tap();
    await expect(page.locator('aqp-image-preview-dialog')).toBeVisible();
    await expect(page.getByTestId('zoom-select')).toBeEnabled({ timeout: 15_000 });
    expect(page.url()).toBe(url);
    const dialogBox = (await page.locator('.ipd').boundingBox())!;
    expect(dialogBox.width).toBeLessThanOrEqual(390);
    await page.getByRole('button', { name: /^Close .* image preview$/ }).tap();
    await expect(page.locator('aqp-image-preview-dialog')).toHaveCount(0);
  });
});
