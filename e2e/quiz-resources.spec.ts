import { test, expect } from '@playwright/test';
import { HEADING, NEXT_BTN, RESULTS_BTN, correctIndicesForHeading, diQuiz, startQuizViaUi } from './helpers';

/**
 * The Results-page "Brush up your knowledge" panel, end to end.
 *
 * These links used to come from the `resources` block of the Angular client
 * asset `assets/data/quiz.json`. They now come from
 * `GET /api/quizzes/:quizId/resources`, served from PostgreSQL — which is
 * what let that asset actually be deleted (Angular Stage 14, S6p).
 *
 * Run against the e2e database, which Stage 15 seeds from a deterministic
 * SYNTHETIC bank (backend/test/helpers/synthetic-quiz-bank.json, the same
 * fixture the backend's own unit tests use) rather than any real quiz
 * content — that fixture is the actual ground truth for what the running
 * app serves during E2E.
 *
 * `fixture-gadgets` is used because it is the one quiz the fixture's
 * top-level `resources` block assigns links to, and it already has helpers
 * in this suite.
 */

const QUIZ = 'fixture-gadgets';

/** Resources the seeded bank holds for this quiz, in source order. */
const EXPECTED: readonly { title: string; url: string; host?: string }[] =
  (JSON.parse(
    require('node:fs').readFileSync('backend/test/helpers/synthetic-quiz-bank.json', 'utf8')
  ).resources ?? [])
    .find((entry: { quizId: string }) => entry.quizId === QUIZ)
    ?.resources ?? [];

test('the Results resources panel is served by the API, not the local asset', async ({ page }) => {
  expect(EXPECTED.length).toBeGreaterThan(0);

  // Record what the page asks for, so the assertions below are about the
  // SOURCE and not merely about the rendered text.
  const resourceCalls: string[] = [];
  const localAssetCalls: string[] = [];
  page.on('request', (request) => {
    const url = request.url();
    if (url.includes('/resources')) resourceCalls.push(url);
    if (url.includes('assets/data/quiz.json')) localAssetCalls.push(url);
  });

  // Public UI, not a direct goto — see achievements.spec.ts's comment on
  // Root Cause A (direct-route P1).
  await startQuizViaUi(page, QUIZ, /fixture gadgets/i);
  const rows = page.locator('.option-row');

  // Play the quiz through, answering correctly, to reach the Results page.
  const total = diQuiz.questions.length;
  for (let i = 0; i < total; i++) {
    await rows.first().waitFor({ state: 'visible' });
    const heading = (await page.locator(HEADING).first().textContent()) ?? '';
    for (const correct of correctIndicesForHeading(diQuiz, heading)) {
      await rows.nth(correct).click();
    }
    if (i < total - 1) {
      await page.locator(NEXT_BTN).click();
      await expect(page).toHaveURL(new RegExp(`/${i + 2}$`));
    }
  }

  await page.locator(RESULTS_BTN).click();
  await expect(page).toHaveURL(/\/results\//);

  // From here on, watch the RESOURCES window specifically.
  //
  // S6p: the app no longer fetches `assets/data/quiz.json` at ALL — the
  // bootstrap fetch was removed and the asset itself deleted — so
  // localAssetCalls staying empty for the whole run is no longer even a
  // narrow claim about this one panel. The reset below is kept anyway so
  // this assertion still reads as "rendering THIS panel reads the API and
  // does not read the (now nonexistent) asset" on its own, without relying
  // on a fact about the rest of the run.
  resourceCalls.length = 0;
  localAssetCalls.length = 0;

  // The Results page is sectioned and the section nav lives inside the hamburger dropdown: open it and pick Resources.
  await page.locator('.hamburger-btn').click();
  await page.locator('.nav-dropdown').waitFor({ state: 'visible' });
  await page.getByRole('button', { name: 'Resources' }).click();

  // The list is then always visible (there is no collapsed panel any more). Each item is ONE
  // native button that opens its link with window.open, so the destination is observed by recording that call.
  await page.evaluate(() => {
    (window as any).__opened = [];
    window.open = ((url?: string | URL) => { (window as any).__opened.push(String(url)); return null; }) as typeof window.open;
  });
  const items = page.locator('.resources-rows li');
  await items.first().locator('button.resource-row').waitFor({ state: 'visible', timeout: 20_000 });
  await expect(items).toHaveCount(EXPECTED.length);

  // Same links, in the same order the source lists them: the visible row text, and where each button goes.
  for (const [i, resource] of EXPECTED.entries()) {
    const visible = resource.host ? resource.title + ' — ' + resource.host : resource.title;
    await expect(items.nth(i).locator('.resource-visible')).toHaveText(visible);
    await items.nth(i).locator('button.resource-row').click();
    await expect.poll(() => page.evaluate(() => (window as any).__opened.length)).toBe(i + 1);
    expect(await page.evaluate((n) => (window as any).__opened[n], i)).toBe(resource.url);
  }

  // THE SOURCE. The API was asked for these links...
  expect(resourceCalls.some((url) => url.includes(`/quizzes/${QUIZ}/resources`))).toBe(true);

  // ...and rendering the panel read no local asset at all.
  expect(localAssetCalls).toEqual([]);
});
