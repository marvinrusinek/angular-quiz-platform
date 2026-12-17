import { test, expect, type Locator, type Page } from '@playwright/test';
import { HEADING, NEXT_BTN, correctRowsForHeading, startQuizViaUi, tsQuiz } from './helpers';

/**
 * TODO #76: the colours of the answer options must SURVIVE A PAGE REFRESH: a single-answer question answered wrong and then right came back with the wrong option GRAY
 * instead of red (the pre-load reset wiped the selection history that the refresh had just restored). Red = a wrong pick the player made, green = the correct answer,
 * gray = everything else (locked). These tests record how every option looks, refresh, and require the same look; the main scenario also pins the exact colours.
 * fixture-widgets: Q1 is single-answer (1 correct of 3), Q7 multi-answer (2 correct of 4). The synthetic bank is served by the isolated e2e backend.
 */

const RED = 'rgb(255, 0, 0)';
const GREEN = 'rgb(67, 231, 86)';
const GRAY = 'rgb(160, 160, 160)';

const rowsOf = (page: Page): Locator => page.locator('.option-row');

type Look = { incorrect: boolean; correct: boolean; bg: string; disabled: boolean };

/** The PAINTED colour of a row: a pixel from its own screenshot (the red/green is drawn on a layer the row's computed background does not show). */
async function paintedColour(page: Page, row: Locator): Promise<string> {
  const png = (await row.screenshot()).toString('base64');
  return page.evaluate(async (b64) => {
    const img = new Image();
    img.src = 'data:image/png;base64,' + b64;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const ctx = c.getContext('2d')!;
    ctx.drawImage(img, 0, 0);
    const [r, g, b] = ctx.getImageData(10, Math.floor(img.height / 2), 1, 1).data;
    return 'rgb(' + r + ', ' + g + ', ' + b + ')';
  }, png);
}

const looks = async (page: Page): Promise<Look[]> => {
  await page.waitForTimeout(600); // let the colour transitions settle
  const rows = rowsOf(page);
  const flags = await page.evaluate(() =>
    Array.from(document.querySelectorAll<HTMLElement>('.option-row')).map((r) => ({
      incorrect: r.classList.contains('incorrect-option'),
      correct: r.classList.contains('correct-option'),
      disabled: /disabled/.test(r.className)
    }))
  );
  const out: Look[] = [];
  for (let i = 0; i < flags.length; i++) out.push({ ...flags[i], bg: await paintedColour(page, rows.nth(i)) });
  return out;
};

async function heading(page: Page): Promise<string> {
  return ((await page.locator(HEADING).textContent()) ?? '').trim();
}

/** The DOM rows that are correct / wrong for the question on screen (shuffle-immune: matched by text against the fixture). */
async function split(page: Page): Promise<{ correct: number[]; wrong: number[] }> {
  const rows = rowsOf(page);
  const correct = await correctRowsForHeading(rows, tsQuiz, await heading(page));
  const wrong = Array.from({ length: await rows.count() }, (_, i) => i).filter((i) => !correct.includes(i));
  return { correct, wrong };
}

async function click(page: Page, row: number): Promise<void> {
  await rowsOf(page).nth(row).click();
  await page.waitForTimeout(700); // the verdict round trip
}

async function refresh(page: Page): Promise<void> {
  await page.reload();
  await rowsOf(page).first().waitFor({ state: 'visible', timeout: 20_000 });
  await page.waitForTimeout(1500);
}

async function start(page: Page): Promise<void> {
  await startQuizViaUi(page, 'fixture-widgets', /fixture widgets/i);
}

async function goTo(page: Page, question: number): Promise<void> {
  // legitimate progression: answer each earlier question correctly (shuffle-immune) and press Next
  for (let q = 1; q < question; q++) {
    const rows = rowsOf(page);
    await rows.first().waitFor({ state: 'visible', timeout: 20_000 });
    for (const i of await correctRowsForHeading(rows, tsQuiz, await heading(page))) await click(page, i);
    await page.locator(NEXT_BTN).click();
    await expect(page).toHaveURL(new RegExp(`/${q + 1}$`));
  }
  await rowsOf(page).first().waitFor({ state: 'visible', timeout: 20_000 });
}

test.describe('answer option colours survive a refresh: single answer (fixture-widgets Q1)', () => {
  test('wrong then right: the wrong option stays RED, the right one GREEN, the rest GRAY (the reported bug)', async ({ page }) => {
    await start(page);
    const { correct, wrong } = await split(page);
    await click(page, wrong[0]);
    await click(page, correct[0]);
    const before = await looks(page);
    expect(before[wrong[0]]).toMatchObject({ incorrect: true, bg: RED });
    expect(before[correct[0]]).toMatchObject({ correct: true, bg: GREEN });
    expect(before[wrong[1]].bg).toBe(GRAY);

    await refresh(page);
    const after = await looks(page);
    expect(after[wrong[0]]).toMatchObject({ incorrect: true, bg: RED }); // was GRAY
    expect(after[correct[0]]).toMatchObject({ correct: true, bg: GREEN });
    expect(after[wrong[1]].bg).toBe(GRAY);
    expect(after[wrong[1]].incorrect).toBe(false); // an option the player never picked is never red
  });

  test('wrong, wrong, then right: BOTH wrong picks stay red after a refresh; the untouched option stays gray', async ({ page }) => {
    await start(page);
    const { correct, wrong } = await split(page);
    await click(page, wrong[0]);
    await click(page, wrong[1]);
    await click(page, correct[0]);
    const before = await looks(page);
    await refresh(page);
    const after = await looks(page);
    expect(after[wrong[0]]).toMatchObject({ incorrect: true, bg: RED });
    expect(after[wrong[1]]).toMatchObject({ incorrect: true, bg: RED });
    expect(after[correct[0]]).toMatchObject({ correct: true, bg: GREEN });
    expect(after).toEqual(before);
  });

  test('right only: green stays green, the rest gray, nothing red', async ({ page }) => {
    await start(page);
    const { correct, wrong } = await split(page);
    await click(page, correct[0]);
    const before = await looks(page);
    await refresh(page);
    const after = await looks(page);
    expect(after[correct[0]]).toMatchObject({ correct: true, bg: GREEN });
    for (const w of wrong) expect(after[w]).toMatchObject({ incorrect: false, bg: GRAY });
    expect(after).toEqual(before);
  });

  test('wrong only (question still open): the wrong pick stays red and nothing is revealed or locked', async ({ page }) => {
    await start(page);
    const { correct, wrong } = await split(page);
    await click(page, wrong[0]);
    const before = await looks(page);
    expect(before[wrong[0]]).toMatchObject({ incorrect: true, bg: RED });
    await refresh(page);
    const after = await looks(page);
    expect(after).toEqual(before);
    expect(after[correct[0]].correct).toBe(false); // the right answer is not revealed
    expect(after[correct[0]].disabled).toBe(false); // and the player can still answer
  });

  test('question navigation: wrong then right, Next, Previous (red kept) and a refresh on the revisit (red kept)', async ({ page }) => {
    await start(page);
    const { correct, wrong } = await split(page);
    await click(page, wrong[0]);
    await click(page, correct[0]);
    await page.locator(NEXT_BTN).click();
    await expect(page).toHaveURL(/\/2$/);
    await rowsOf(page).first().waitFor({ state: 'visible' });
    await page.getByRole('button', { name: /previous question/i }).click();
    await expect(page).toHaveURL(/\/1$/);
    await rowsOf(page).first().waitFor({ state: 'visible' });
    await page.waitForTimeout(1000);
    const revisit = await looks(page);
    expect(revisit[wrong[0]]).toMatchObject({ incorrect: true, bg: RED });
    await refresh(page);
    const after = await looks(page);
    expect(after[wrong[0]]).toMatchObject({ incorrect: true, bg: RED });
    expect(after[correct[0]]).toMatchObject({ correct: true, bg: GREEN });
  });

  test('the Next button stays enabled and the selection message / progress are unchanged by the refresh', async ({ page }) => {
    await start(page);
    const { correct, wrong } = await split(page);
    await click(page, wrong[0]);
    await click(page, correct[0]);
    await expect(page.locator(NEXT_BTN)).toBeEnabled();
    await refresh(page);
    await expect(page.locator(NEXT_BTN)).toBeEnabled();
    await expect(page).toHaveURL(/\/1$/);
  });
});

test.describe('answer option colours survive a refresh: multiple answer (fixture-widgets Q7)', () => {
  test('a wrong pick plus every correct one: the wrong pick stays red, the correct ones green, the rest gray', async ({ page }) => {
    await start(page);
    await goTo(page, 7);
    const { correct, wrong } = await split(page);
    expect(correct.length).toBe(2);
    await click(page, wrong[0]);
    for (const i of correct) await click(page, i);
    const before = await looks(page);
    expect(before[wrong[0]]).toMatchObject({ incorrect: true });
    await refresh(page);
    const after = await looks(page);
    expect(after[wrong[0]].incorrect).toBe(true);
    for (const i of correct) expect(after[i].correct).toBe(true);
    expect(after).toEqual(before);
  });

  test('every correct pick and nothing else: green on the picks, gray on the rest, nothing red', async ({ page }) => {
    await start(page);
    await goTo(page, 7);
    const { correct, wrong } = await split(page);
    for (const i of correct) await click(page, i);
    const before = await looks(page);
    await refresh(page);
    const after = await looks(page);
    for (const i of correct) expect(after[i].correct).toBe(true);
    for (const w of wrong) expect(after[w].incorrect).toBe(false);
    expect(after).toEqual(before);
  });

  test('a partial pick (one of two correct): it looks the same after a refresh and the question stays open', async ({ page }) => {
    await start(page);
    await goTo(page, 7);
    const { correct } = await split(page);
    await click(page, correct[0]);
    const before = await looks(page);
    await refresh(page);
    const after = await looks(page);
    expect(after).toEqual(before);
    expect(after[correct[1]].disabled).toBe(false);
  });

  test('a wrong-only pick: it looks the same after a refresh', async ({ page }) => {
    await start(page);
    await goTo(page, 7);
    const { wrong } = await split(page);
    await click(page, wrong[0]);
    const before = await looks(page);
    await refresh(page);
    expect(await looks(page)).toEqual(before);
  });
});

// KNOWN, PRE-EXISTING FAILURE (documented in docs/runbooks/known-issues/timeout-refresh-restoration.md, not part of TODO #76): after a wrong pick and the question timer
// running out, a refresh does not restore the wrong pick's red and the timer restarts. It fails identically on the code from before #76. Kept as an EXPECTED FAILURE
// (test.fail): it keeps running, and when the underlying issue is fixed it will start passing and Playwright will flag it so this marker is removed.
test('a timed-out question looks the same after a refresh (a wrong pick, then the timer runs out)', async ({ page }) => {
  test.fail(true, 'Known pre-existing issue: timeout state is not restored after a refresh (see docs/runbooks/known-issues/timeout-refresh-restoration.md)');
  test.setTimeout(150_000);
  await start(page);
  const { wrong } = await split(page);
  await click(page, wrong[0]);
  await expect(page.locator(HEADING)).toContainText(/correct because/i, { timeout: 90_000 }); // the explanation appears when the timer expires
  await page.waitForTimeout(1000);
  const before = await looks(page);
  await refresh(page);
  const after = await looks(page);
  expect(after.map((l) => l.incorrect)).toEqual(before.map((l) => l.incorrect));
  expect(after.map((l) => l.correct)).toEqual(before.map((l) => l.correct));
});

test.describe('single answer: one and two DISTINCT wrong picks before the right one (exact identities, before and after a refresh)', () => {
  for (const wrongCount of [1, 2]) { // fixture-widgets Q1 has 3 options (1 right), so 2 is the most; three wrong picks are covered by the Forms quiz runs and the unit tests
    test(`${wrongCount} wrong pick(s), then the right one: exactly those options are red, the right one green, the rest gray, also after a refresh`, async ({ page }) => {
      await start(page);
      const { correct, wrong } = await split(page);
      const picked = wrong.slice(0, wrongCount);
      const untouched = wrong.slice(wrongCount);
      for (const w of picked) await click(page, w);
      await click(page, correct[0]);

      const check = async (when: string) => {
        const l = await looks(page);
        for (const w of picked) expect(l[w], `${when}: wrong pick row ${w} is red`).toMatchObject({ incorrect: true, correct: false });
        expect(l[correct[0]], `${when}: the right row is green`).toMatchObject({ correct: true, incorrect: false, bg: GREEN });
        for (const u of untouched) expect(l[u], `${when}: untouched row ${u} is gray`).toMatchObject({ incorrect: false, correct: false, bg: GRAY });
        expect(l.filter((x) => x.incorrect).length).toBe(wrongCount); // the exact count, no more and no fewer
      };
      await check('before the refresh');
      await refresh(page);
      await check('after the refresh');
      await refresh(page); // and a second refresh changes nothing
      await check('after a second refresh');
    });
  }

  test('a refresh in the MIDDLE of the attempt: wrong, refresh, wrong, right, refresh keeps both wrong picks red', async ({ page }) => {
    await start(page);
    const { correct, wrong } = await split(page);
    await click(page, wrong[0]);
    await refresh(page);
    await click(page, wrong[1]);
    await click(page, correct[0]);
    await refresh(page);
    const l = await looks(page);
    expect(l[wrong[0]].incorrect).toBe(true);
    expect(l[wrong[1]].incorrect).toBe(true);
    expect(l[correct[0]]).toMatchObject({ correct: true, bg: GREEN });
  });

  test('question 2: two wrong picks then the right one, refreshed on the deep link', async ({ page }) => {
    await start(page);
    await goTo(page, 2);
    const { correct, wrong } = await split(page);
    await click(page, wrong[0]);
    await click(page, wrong[1]);
    await click(page, correct[0]);
    await refresh(page);
    const l = await looks(page);
    expect(l[wrong[0]].incorrect).toBe(true);
    expect(l[wrong[1]].incorrect).toBe(true);
    expect(l[correct[0]]).toMatchObject({ correct: true, bg: GREEN });
  });
});
