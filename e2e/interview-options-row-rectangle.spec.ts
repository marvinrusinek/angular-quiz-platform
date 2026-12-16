import { test, expect, type Page } from '@playwright/test';

/**
 * TODO #73 (Interview Mode): the answer options share the option-list partial with Weak Areas Practice, so the native radio / checkbox covers the WHOLE row there too
 * (Narrator's Scan Mode outlines the UI Automation bounding box of the input; it used to be only the 18 px circle). Isolated: an interview session reference is SEEDED into
 * sessionStorage and EVERY /api/ request is answered by a mock (a tiny in-memory "server" that keeps the answers), so nothing reaches a backend or a database.
 */

const QUESTIONS = [
  { questionId: 'q1', sourceQuizId: 'forms', questionText: 'Single choice question?', type: 'single', flagged: false, options: [1, 2, 3].map((n) => ({ optionId: n, text: ['Alpha', 'Beta', 'Gamma'][n - 1] })) },
  { questionId: 'q2', sourceQuizId: 'forms', questionText: 'Multiple choice question?', type: 'multiple', flagged: false, options: [11, 12, 13, 14].map((n) => ({ optionId: n, text: ['One', 'Two', 'Three', 'Four'][n - 11] })) }
];

async function open(page: Page, width = 1000): Promise<{ saved: Map<string, number[]>; requests: string[] }> {
  await page.setViewportSize({ width, height: 900 });
  const saved = new Map<string, number[]>();
  const requests: string[] = [];
  await page.route(/\/api\//, async (route) => {
    const req = route.request();
    const url = req.url();
    requests.push(`${req.method()} ${url}`);
    const json = (body: unknown) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
    const put = url.match(/\/interview-sessions\/[^/]+\/answers\/([^/?]+)/);
    if (req.method() === 'PUT' && put) {
      const ids = (req.postDataJSON() as { selectedOptionIds: number[] }).selectedOptionIds.slice().sort((a, b) => a - b);
      saved.set(decodeURIComponent(put[1]), ids);
      return json({ saved: true, questionId: decodeURIComponent(put[1]), selectedOptionIds: ids, answeredCount: saved.size, questionCount: QUESTIONS.length });
    }
    if (req.method() === 'GET' && /\/interview-sessions\/e2e-int$/.test(url)) {
      const now = Date.now();
      return json({
        sessionId: 'e2e-int',
        status: 'active',
        createdAt: new Date(now - 60_000).toISOString(),
        expiresAt: new Date(now + 3_600_000).toISOString(),
        durationSeconds: 3660,
        remainingSeconds: 3600,
        config: { mode: 'custom', topicIds: ['forms'], questionCount: 2 },
        questions: QUESTIONS,
        answers: Array.from(saved.entries()).map(([questionId, selectedOptionIds]) => ({ questionId, selectedOptionIds }))
      });
    }
    return json({});
  });
  await page.addInitScript(() => sessionStorage.setItem('interviewSessionRef:v2', JSON.stringify({ version: 2, sessionId: 'e2e-int', sessionToken: 'tok', currentIndex: 0 })));
  await page.goto('/interview/session/e2e-int');
  await page.locator('.io-list .io-option').first().waitFor({ state: 'visible', timeout: 30_000 });
  await page.waitForTimeout(500);
  return { saved, requests };
}

const geometry = (page: Page) =>
  page.evaluate(() =>
    Array.from(document.querySelectorAll<HTMLElement>('.io-list .io-option')).map((row) => {
      const input = row.querySelector('input')!.getBoundingClientRect();
      const r = row.getBoundingClientRect();
      const text = row.querySelector('.io-text')!.getBoundingClientRect();
      return { row: [r.x, r.y, r.width, r.height], input: [input.x, input.y, input.width, input.height], textLeft: text.left - r.left };
    })
  );

async function tabToOptions(page: Page): Promise<void> {
  for (let i = 0; i < 30; i++) {
    await page.keyboard.press('Tab');
    if (await page.evaluate(() => !!document.activeElement?.matches('.io-list input'))) return;
  }
  throw new Error('the answer options were never reached with Tab');
}

const next = (page: Page) => page.getByRole('button', { name: /next question/i });
const previous = (page: Page) => page.getByRole('button', { name: /previous question/i });
const checkedNow = (page: Page) => page.evaluate(() => Array.from(document.querySelectorAll<HTMLInputElement>('.io-list input')).map((i) => i.checked));

test.describe('interview options, single answer (radio)', () => {
  test('the native radio fills the entire answer row, the layout is unchanged', async ({ page }) => {
    await open(page);
    const g = await geometry(page);
    expect(g.length).toBe(3);
    for (const o of g) {
      for (let i = 0; i < 4; i++) expect(Math.abs(o.input[i] - o.row[i])).toBeLessThan(1);
      expect(o.input[2]).toBeGreaterThan(150);
      expect(Math.abs(o.textLeft - 47)).toBeLessThan(1.5);
    }
  });

  test('semantics and names are untouched: radiogroup with its hint, named radios, hidden text, one control per row', async ({ page }) => {
    await open(page);
    const m = await page.evaluate(() => {
      const list = document.querySelector('.io-list')!;
      const hintId = list.getAttribute('aria-describedby');
      return {
        role: list.getAttribute('role'),
        hint: hintId ? document.getElementById(hintId)?.textContent?.trim() : null,
        types: Array.from(list.querySelectorAll<HTMLInputElement>('input')).map((i) => i.type),
        names: Array.from(list.querySelectorAll('input')).map((i) => i.getAttribute('aria-label')),
        textHidden: Array.from(list.querySelectorAll('.io-text')).every((t) => t.getAttribute('aria-hidden') === 'true'),
        tabindex: list.querySelectorAll('[tabindex]').length,
        rows: list.querySelectorAll('.io-option').length
      };
    });
    expect(m.role).toBe('radiogroup');
    expect(m.hint).toContain('Use arrow keys');
    expect(m.types).toEqual(['radio', 'radio', 'radio']);
    expect(m.names).toEqual(['Alpha', 'Beta', 'Gamma']);
    expect(m.textHidden).toBe(true);
    expect(m.tabindex).toBe(0);
    expect(m.rows).toBe(3);
  });

  test('clicking anywhere on the row selects it, the answer is saved and survives a refresh and navigation', async ({ page }) => {
    const { saved } = await open(page);
    const row = page.locator('.io-list .io-option').nth(1);
    const box = (await row.boundingBox())!;
    await page.mouse.click(box.x + box.width - 20, box.y + box.height / 2); // nowhere near the 18 px control
    await expect(row.locator('input')).toBeChecked();
    await expect.poll(() => saved.get('q1')).toEqual([2]); // saved through the same path as before
    await next(page).click(); // question 2
    await expect(page.locator('.io-list input[type="checkbox"]').first()).toBeVisible();
    await previous(page).click(); // back: the answer is still there
    await expect(page.locator('.io-list .io-option').nth(1).locator('input')).toBeChecked();
    await page.reload();
    await page.locator('.io-list .io-option').first().waitFor({ state: 'visible', timeout: 30_000 });
    await expect(page.locator('.io-list .io-option').nth(1).locator('input')).toBeChecked(); // restored by the (mock) server
  });

  test('keyboard: Tab reaches the group, the arrow keys move the selection and the full-row focus outline shows', async ({ page }) => {
    await open(page);
    const before = await geometry(page);
    await tabToOptions(page);
    const outline = await page.evaluate(() => {
      const row = document.querySelector('.io-list .io-option:has(input:focus-visible)') as HTMLElement | null;
      if (!row) return null;
      const cs = getComputedStyle(row);
      return { w: cs.outlineWidth, style: cs.outlineStyle, offset: cs.outlineOffset };
    });
    expect(outline).toEqual({ w: '3px', style: 'solid', offset: '2px' });
    expect(await geometry(page)).toEqual(before); // the row did not move
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('.io-list input').nth(1)).toBeFocused();
    await expect(page.locator('.io-list input').nth(1)).toBeChecked();
    await expect(page.locator('.io-list input').first()).not.toBeChecked();
  });

  test('the drawn radio: an 18 px circle, the dot only when checked; dark mode and forced colors keep it visible', async ({ page }) => {
    await open(page);
    const row = page.locator('.io-list .io-option').nth(2);
    const read = () => row.evaluate((el) => ({ w: getComputedStyle(el, '::before').width, radius: getComputedStyle(el, '::before').borderTopLeftRadius, clip: getComputedStyle(el, '::after').clipPath }));
    expect(await read()).toEqual({ w: '18px', radius: '50%', clip: 'none' });
    await row.locator('input').check({ force: true });
    expect((await read()).clip).not.toBe('none');
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
    expect(await page.locator('.io-list .io-option').first().evaluate((el) => getComputedStyle(el, '::before').borderTopColor)).toBe('rgb(154, 154, 154)');
    await page.emulateMedia({ forcedColors: 'active' });
    expect(await page.locator('.io-list .io-option').first().evaluate((el) => getComputedStyle(el, '::before').borderTopStyle)).toBe('solid');
  });
});

test.describe('interview options, multiple answer (checkbox)', () => {
  async function toMulti(page: Page) {
    const server = await open(page);
    await next(page).click();
    await page.locator('.io-list input[type="checkbox"]').first().waitFor({ state: 'visible' });
    return server;
  }

  test('the native checkbox fills the entire answer row, the layout is unchanged', async ({ page }) => {
    await toMulti(page);
    const g = await geometry(page);
    expect(g.length).toBe(4);
    for (const o of g) {
      for (let i = 0; i < 4; i++) expect(Math.abs(o.input[i] - o.row[i])).toBeLessThan(1);
      expect(Math.abs(o.textLeft - 47)).toBeLessThan(1.5);
    }
  });

  test('semantics: a plain group (no radiogroup hint), named checkboxes, hidden text', async ({ page }) => {
    await toMulti(page);
    const m = await page.evaluate(() => {
      const list = document.querySelector('.io-list')!;
      return { role: list.getAttribute('role'), describedby: list.getAttribute('aria-describedby'), names: Array.from(list.querySelectorAll('input')).map((i) => i.getAttribute('aria-label')), types: Array.from(list.querySelectorAll<HTMLInputElement>('input')).map((i) => i.type), hidden: Array.from(list.querySelectorAll('.io-text')).every((t) => t.getAttribute('aria-hidden') === 'true') };
    });
    expect(m.role).toBe('group');
    expect(m.describedby).toBeNull();
    expect(m.names).toEqual(['One', 'Two', 'Three', 'Four']);
    expect(new Set(m.types)).toEqual(new Set(['checkbox']));
    expect(m.hidden).toBe(true);
  });

  test('Tab moves between checkboxes, Space toggles each independently, clicking the row toggles it, and the answer is saved', async ({ page }) => {
    const { saved } = await toMulti(page);
    await tabToOptions(page);
    await page.keyboard.press('Space'); // One
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Space'); // Three
    await expect.poll(() => checkedNow(page)).toEqual([true, false, true, false]);
    await expect.poll(() => saved.get('q2')).toEqual([11, 13]);
    const row = page.locator('.io-list .io-option').nth(3);
    const box = (await row.boundingBox())!;
    await page.mouse.click(box.x + box.width - 20, box.y + box.height / 2); // Four, from the far right of the row
    await expect.poll(() => checkedNow(page)).toEqual([true, false, true, true]);
    await row.locator('input').uncheck({ force: true });
    await expect.poll(() => checkedNow(page)).toEqual([true, false, true, false]);
  });

  test('the drawn checkbox: an 18 px rounded square, the tick only when checked', async ({ page }) => {
    await toMulti(page);
    const row = page.locator('.io-list .io-option').nth(1);
    const read = () => row.evaluate((el) => ({ w: getComputedStyle(el, '::before').width, radius: getComputedStyle(el, '::before').borderTopLeftRadius, clip: getComputedStyle(el, '::after').clipPath }));
    expect(await read()).toEqual({ w: '18px', radius: '3px', clip: 'none' });
    await row.locator('input').check({ force: true });
    expect((await read()).clip).not.toBe('none');
  });
});

test('nothing reached a backend: every /api/ request was answered by the mock (sessions are only ever read, answers only PUT to the mock)', async ({ page }) => {
  const { requests } = await open(page);
  expect(requests.every((r) => /^(GET|PUT|POST) /.test(r))).toBe(true);
  expect(requests.some((r) => /interview-sessions/.test(r))).toBe(true); // the session was loaded from the mock, not a backend
});
