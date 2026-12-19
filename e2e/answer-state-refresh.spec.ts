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

const dots = (page: Page) =>
  page.evaluate(() => Array.from(document.querySelectorAll('.paging-dots .dot')).map((d) => (/correct/.test(d.className) ? 'correct' : /wrong/.test(d.className) ? 'wrong' : 'other')));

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

// TODO #81 (was a known pre-existing failure): after a wrong pick and the timer running out, a refresh keeps the question expired.
test('a timed-out question stays expired after a refresh (timer at 0, explanation shown, red pick kept, options locked, Next enabled), also after a second refresh', async ({ page }) => {
  test.setTimeout(150_000);
  await start(page);
  const { wrong } = await split(page);
  await click(page, wrong[0]);
  await expect(page.locator(HEADING)).toContainText(/correct because/i, { timeout: 90_000 }); // the explanation appears when the timer expires
  await page.waitForTimeout(1000);
  const before = await looks(page);
  expect(before[wrong[0]].incorrect).toBe(true);
  await expect(page.locator(NEXT_BTN), 'Next pulses on a live expiry').toHaveClass(/advance-cue/);
  const dotBefore = (await dots(page))[0];
  expect(dotBefore).not.toBe('correct');
  for (const label of ['first refresh', 'second refresh']) {
    await refresh(page);
    const after = await looks(page);
    expect(after.map((l) => l.incorrect), label + ': the wrong pick stays red').toEqual(before.map((l) => l.incorrect));
    expect(after.every((l) => l.disabled), label + ': every option stays locked').toBe(true);
    await expect(page.locator(HEADING), label + ': the explanation stays visible').toContainText(/correct because/i);
    await expect(page.locator('.scoreboard-timer .scoreboard'), label + ': the timer stays expired, no restart').toContainText('0:00');
    await expect(page.locator(NEXT_BTN), label + ': Next stays enabled').toBeEnabled();
    await expect(page.locator(NEXT_BTN), label + ': Next pulses (the existing advance cue) like a normal expiry').toHaveClass(/advance-cue/);
    await expect.poll(async () => (await dots(page))[0], { timeout: 5000, message: label + ': the dot is the same as before the refresh' }).toBe(dotBefore);
  }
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

test('TODO #76 follow-up: after a refresh every restored colour appears TOGETHER on the first render, even while the re-check is slow, with no fade-in', async ({ page }) => {
  await start(page);
  const { correct, wrong } = await split(page);
  await click(page, wrong[0]);
  await click(page, wrong[1]);
  await page.addInitScript(() => {
    (window as any).__frames = [];
    let last = '';
    const sample = () => {
      const rows = Array.from(document.querySelectorAll<HTMLElement>('.option-row'));
      if (rows.length) {
        const s = rows.map((r) => (r.classList.contains('incorrect-option') ? 'R' : '-') + ':' + getComputedStyle(r).backgroundColor).join('|');
        if (s !== last) { last = s; (window as any).__frames.push(s); }
      }
      requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  });
  // a slow re-check (the live backend answers in about a second), so any dependence on its reply would show
  await page.route(/\/check/, async (route) => { await new Promise((r) => setTimeout(r, 1500)); await route.continue(); });
  await page.reload();
  await rowsOf(page).first().waitFor({ state: 'visible', timeout: 20_000 });
  await page.waitForTimeout(3500);
  const frames = await page.evaluate(() => (window as any).__frames as string[]);
  const parsed = frames.map((f) => f.split('|').map((x) => ({ red: x.startsWith('R'), bg: x.slice(2) })));
  const firstWithRed = parsed.findIndex((rows) => rows.some((r) => r.red));
  expect(firstWithRed).toBeGreaterThanOrEqual(0);
  // the first frame that shows any red already shows BOTH wrong picks, fully red (no fade, no later arrival)
  const first = parsed[firstWithRed];
  for (const w of wrong.slice(0, 2)) {
    expect(first[w].red, `row ${w} is red in the first frame that shows red`).toBe(true);
    expect(first[w].bg).toBe('rgb(255, 0, 0)');
  }
  expect(first[correct[0]].red).toBe(false);
});

test.describe('TODO #76 follow-up: a pending check never shows an incorrect verdict that was not judged', () => {
  test('a NEW pick is neutral (not red) while its check is in flight, and red only once the verdict lands', async ({ page }) => {
    await start(page);
    const { wrong } = await split(page);
    await page.route(/\/check/, async (route) => { await new Promise((r) => setTimeout(r, 2000)); await route.continue(); });
    await rowsOf(page).nth(wrong[0]).click();
    await page.waitForTimeout(500);
    expect((await looks(page))[wrong[0]].incorrect, 'unjudged pick is not red while checking').toBe(false);
    await page.waitForTimeout(2500);
    expect((await looks(page))[wrong[0]].incorrect, 'red once judged').toBe(true);
  });

  test('refresh while the re-check FAILS (network error): the judged wrong pick stays red, nothing else turns red or is revealed', async ({ page }) => {
    await start(page);
    const { correct, wrong } = await split(page);
    await click(page, wrong[0]);
    await page.route(/\/check/, (route) => route.abort());
    await refresh(page);
    const l = await looks(page);
    expect(l[wrong[0]].incorrect).toBe(true);
    for (const i of [wrong[1], correct[0]]) expect(l[i], `row ${i} neither red nor revealed`).toMatchObject({ incorrect: false, correct: false });
  });

  test('refresh with a slow re-check after the RIGHT answer: the right row stays green, no row turns red', async ({ page }) => {
    await start(page);
    const { correct } = await split(page);
    await click(page, correct[0]);
    await page.route(/\/check/, async (route) => { await new Promise((r) => setTimeout(r, 1500)); await route.continue(); });
    await page.reload();
    await rowsOf(page).first().waitFor({ state: 'visible', timeout: 20_000 });
    for (const wait of [400, 1500, 2500]) {
      await page.waitForTimeout(wait);
      const l = await looks(page);
      expect(l[correct[0]].incorrect, 'the right answer is never red').toBe(false);
      expect(l.filter((x) => x.incorrect).length, 'no row is red').toBe(0);
    }
    expect((await looks(page))[correct[0]]).toMatchObject({ correct: true, bg: GREEN });
  });
});

test('TODO #81: an UNANSWERED question that expired, refreshed, then left and returned shows no "couldn\'t verify" notice, keeps Next enabled and sends no reveal request', async ({ page }) => {
  test.setTimeout(150_000);
  await start(page);
  await expect(page.locator(HEADING)).toContainText(/correct because/i, { timeout: 90_000 }); // expired with no answer
  const checks: string[] = [];
  page.on('request', (r) => { if (/\/check/.test(r.url())) checks.push(r.url()); });
  await refresh(page);
  await expect(page.locator(NEXT_BTN), 'Next stays enabled after the refresh').toBeEnabled();
  await expect(page.locator('.scoreboard-timer .scoreboard')).toContainText('0:00');
  await page.locator(NEXT_BTN).click();
  await expect(page).toHaveURL(/\/2$/);
  await rowsOf(page).first().waitFor({ state: 'visible', timeout: 20_000 });
  await page.getByRole('button', { name: /previous question/i }).click();
  await expect(page).toHaveURL(/\/1$/);
  await rowsOf(page).first().waitFor({ state: 'visible', timeout: 20_000 });
  await page.waitForTimeout(2500);
  await expect(page.getByText(/couldn.t verify your answer/i)).toHaveCount(0);
  expect(checks, 'no verification request for the already-expired question').toEqual([]);
});

test('TODO #81: a MULTIPLE-answer question with one correct and one wrong pick that expires, then refreshes: no "couldn\'t verify" notice, picks kept, timer 0, Next enabled', async ({ page }) => {
  test.setTimeout(240_000);
  await start(page);
  await goTo(page, 7);
  const { correct, wrong } = await split(page);
  await click(page, correct[0]);
  await click(page, wrong[0]);
  await expect(page.locator(HEADING)).toContainText(/correct because/i, { timeout: 90_000 }); // the question expires with a partial selection
  await page.waitForTimeout(1000);
  const before = await looks(page);
  expect(before[wrong[0]].incorrect).toBe(true);
  const checks: string[] = [];
  page.on('request', (r) => { if (/\/check/.test(r.url())) checks.push(r.url()); });
  await refresh(page);
  await expect(page.getByText(/couldn.t verify your answer/i)).toHaveCount(0);
  await expect(page.locator('.scoreboard-timer .scoreboard')).toContainText('0:00');
  await expect(page.locator(NEXT_BTN)).toBeEnabled();
  await expect(page.locator(NEXT_BTN), 'Next pulses after the refresh too (multiple answer)').toHaveClass(/advance-cue/);
  const after = await looks(page);
  expect(after[wrong[0]].incorrect, 'the wrong pick stays red').toBe(true);
  expect(after[correct[0]].correct, 'the correct pick stays green').toBe(true);
  expect(checks, 'no verification request for the already-expired question').toEqual([]);
});

test('TODO #81: an UNANSWERED multiple-answer question that expires, then refreshes: timer 0, explanation and answers shown, options locked, Next enabled and pulsing, timed-out dot kept, no notice', async ({ page }) => {
  test.setTimeout(240_000);
  await start(page);
  await goTo(page, 7); // fixture-widgets Q7 is multiple answer
  await expect(page.locator(HEADING)).toContainText(/correct because/i, { timeout: 90_000 }); // expires with nothing selected
  await page.waitForTimeout(1000);
  await expect(page.locator(NEXT_BTN), 'Next pulses on a live expiry').toHaveClass(/advance-cue/);
  const timedOutDot = (): Promise<boolean> => page.evaluate(() => Array.from(document.querySelectorAll('.paging-dots .dot')).some((d) => /timed-out/.test(d.className)));
  expect(await timedOutDot(), 'the dot is marked timed-out live').toBe(true);
  const checks: string[] = [];
  page.on('request', (r) => { if (/\/check/.test(r.url())) checks.push(r.url()); });
  await refresh(page);
  await expect(page.getByText(/couldn.t verify your answer/i)).toHaveCount(0);
  await expect(page.locator('.scoreboard-timer .scoreboard')).toContainText('0:00');
  await expect(page.locator(HEADING)).toContainText(/correct because/i);
  const after = await looks(page);
  expect(after.every((l) => l.disabled), 'every option stays locked').toBe(true);
  expect(after.some((l) => l.correct), 'the correct answers stay revealed').toBe(true);
  await expect(page.locator(NEXT_BTN), 'Next is enabled after the refresh').toBeEnabled();
  await expect(page.locator(NEXT_BTN), 'Next pulses after the refresh (the existing advance cue)').toHaveClass(/advance-cue/);
  expect(await timedOutDot(), 'the timed-out dot is kept after the refresh').toBe(true);
  expect(checks, 'no verification request for the already-expired question').toEqual([]);
});

test('TODO #81: the FINAL question expired and refreshed: Show Results is enabled and pulses, no notice, timer 0', async ({ page }) => {
  test.setTimeout(300_000);
  await start(page);
  await goTo(page, tsQuiz.questions.length); // the last question of fixture-widgets
  await expect(page.locator(HEADING)).toContainText(/correct because/i, { timeout: 90_000 });
  await page.waitForTimeout(1000);
  await expect(page.locator('.show-results-btn'), 'Show Results is enabled on a live expiry').toBeEnabled();
  await expect(page.locator('.show-results-btn'), 'and pulses').toHaveClass(/advance-cue/);
  await refresh(page);
  await expect(page.getByText(/couldn.t verify your answer/i)).toHaveCount(0);
  await expect(page.locator('.scoreboard-timer .scoreboard')).toContainText('0:00');
  await expect(page.locator('.show-results-btn'), 'Show Results stays enabled after the refresh').toBeEnabled();
  await expect(page.locator('.show-results-btn'), 'and keeps the existing pulse').toHaveClass(/advance-cue/);
});
