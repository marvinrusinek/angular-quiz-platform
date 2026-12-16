import { test, expect, type Page } from '@playwright/test';

/**
 * TODO #73: in Weak Areas Practice the native radio / checkbox input covers the WHOLE answer row (Narrator's Scan Mode outlines the UI Automation bounding box of the
 * input: it used to be only the 18 px circle), while the visible control is drawn by the row's ::before / ::after. Shared option-list partial (Weak Areas + Interview Mode). Isolated: a practice session is SEEDED into
 * sessionStorage and EVERY /api/ request is answered by a mock, so nothing reaches a backend or a database.
 */

const SINGLE = { questionText: 'Which option is correct?', type: 'single_answer', sourceQuizId: 'forms', options: [1, 2, 3].map((n, i) => ({ optionId: n, displayOrder: i + 1, text: ['Alpha', 'Beta', 'Gamma'][i] })) };
const MULTI = { questionText: 'Select all that are correct', type: 'multiple_answer', sourceQuizId: 'forms', options: [11, 12, 13, 14].map((n, i) => ({ optionId: n, displayOrder: i + 1, text: ['One', 'Two', 'Three', 'Four'][i] })) };
const CORRECT: Record<string, string[]> = { [SINGLE.questionText]: ['Alpha'], [MULTI.questionText]: ['One', 'Three'] };

async function open(page: Page, which: 'single' | 'multi', width = 1000): Promise<void> {
  await page.setViewportSize({ width, height: 900 });
  const requests: string[] = [];
  await page.route(/\/api\//, async (route) => {
    const req = route.request();
    const url = req.url();
    requests.push(`${req.method()} ${url}`);
    const json = (body: unknown) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
    if (req.method() === 'POST' && /\/attempts$/.test(url)) return json({ attemptReceipt: 'r' });
    if (req.method() === 'POST' && /\/questions\/start$/.test(url)) return json({ questionReceipt: 'q' });
    if (req.method() === 'POST' && /\/check$/.test(url)) {
      const body = req.postDataJSON() as { questionText: string; selectedOptionTexts: string[] };
      const right = CORRECT[body.questionText] ?? [];
      const exact = right.length === body.selectedOptionTexts.length && right.every((t) => body.selectedOptionTexts.includes(t));
      if (exact) return json({ status: 'resolved', correct: true, correctOptionTexts: right, explanation: 'ok' });
      return json({ status: 'incomplete', selectedVerdicts: body.selectedOptionTexts.map((text) => ({ text, correct: right.includes(text) })), remainingCorrectCount: 1 });
    }
    return json(url.endsWith('/quizzes') ? [] : {});
  });
  const snapshot = { version: 1, sessionId: 'e2e-isolated', questions: [SINGLE, MULTI], topicIds: ['forms'], answersByIndex: {}, currentIndex: which === 'single' ? 0 : 1, status: 'active', result: null };
  await page.addInitScript((s) => sessionStorage.setItem('weakAreasPracticeSession:v1', JSON.stringify(s)), snapshot);
  await page.goto('/practice/weak-areas');
  await page.locator('.io-list .io-option').first().waitFor({ state: 'visible', timeout: 30_000 });
  await page.waitForTimeout(500);
  // nothing may have reached a backend: every /api/ call above was fulfilled by the mock
  expect(requests.every((r) => !/POST .*\/(answers|sessions|interview)/.test(r))).toBe(true);
}

/** Tab (keyboard modality, so :focus-visible applies) until the first answer input has focus. */
async function tabToOptions(page: Page): Promise<void> {
  for (let i = 0; i < 25; i++) {
    await page.keyboard.press('Tab');
    if (await page.evaluate(() => !!document.activeElement?.matches('.io-list input'))) return;
  }
  throw new Error('the answer options were never reached with Tab');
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

for (const [kind, inputType] of [['single', 'radio'], ['multi', 'checkbox']] as const) {
  test.describe(`weak areas options, ${kind} (${inputType})`, () => {
    test('the native input fills the entire answer row (its bounding box IS the row), not just the 18 px control', async ({ page }) => {
      await open(page, kind);
      const g = await geometry(page);
      expect(g.length).toBe(kind === 'single' ? 3 : 4);
      for (const o of g) {
        for (let i = 0; i < 4; i++) expect(Math.abs(o.input[i] - o.row[i])).toBeLessThan(1);
        expect(o.input[2]).toBeGreaterThan(150); // the whole row, not 18 px
      }
    });

    test('layout is unchanged: the text still starts 47 px into the row (1 border + 16 padding + 18 control + 12 gap)', async ({ page }) => {
      await open(page, kind);
      for (const o of await geometry(page)) expect(Math.abs(o.textLeft - 47)).toBeLessThan(1.5);
    });

    test('native semantics and names are untouched: a real input of the right type, named by aria-label, text hidden from assistive technology, no extra stops', async ({ page }) => {
      await open(page, kind);
      const m = await page.evaluate(() => ({
        types: Array.from(document.querySelectorAll<HTMLInputElement>('.io-list input')).map((i) => i.type),
        names: Array.from(document.querySelectorAll('.io-list input')).map((i) => i.getAttribute('aria-label')),
        textHidden: Array.from(document.querySelectorAll('.io-list .io-text')).every((t) => t.getAttribute('aria-hidden') === 'true'),
        focusable: document.querySelectorAll('.io-list [tabindex]').length,
        inputs: document.querySelectorAll('.io-list input').length,
        rows: document.querySelectorAll('.io-list .io-option').length
      }));
      expect(new Set(m.types)).toEqual(new Set([inputType]));
      expect(m.names).toEqual(kind === 'single' ? ['Alpha', 'Beta', 'Gamma'] : ['One', 'Two', 'Three', 'Four']);
      expect(m.textHidden).toBe(true);
      expect(m.focusable).toBe(0);
      expect(m.inputs).toBe(m.rows); // one control per row
      await expect(page.getByRole(inputType, { name: kind === 'single' ? 'Beta' : 'Two' })).toBeVisible === undefined;
      expect(await page.getByRole(inputType, { name: kind === 'single' ? 'Beta' : 'Two' }).count()).toBe(1);
    });

    test('clicking anywhere on the row selects it (the whole row is the control)', async ({ page }) => {
      await open(page, kind);
      const row = page.locator('.io-list .io-option').nth(1);
      const box = (await row.boundingBox())!;
      await page.mouse.click(box.x + box.width - 20, box.y + box.height / 2); // far right: nowhere near the 18 px control
      await expect(row.locator('input')).toBeChecked();
    });

    test('the drawn control is there: an 18 px box, and the dot / tick only when checked', async ({ page }) => {
      await open(page, kind);
      const row = page.locator('.io-list .io-option').nth(1);
      const read = () =>
        row.evaluate((el) => {
          const b = getComputedStyle(el, '::before');
          const a = getComputedStyle(el, '::after');
          return { w: b.width, h: b.height, bw: b.borderTopWidth, bs: b.borderTopStyle, clip: a.clipPath, radius: b.borderTopLeftRadius };
        });
      const off = await read();
      expect([off.w, off.h, off.bw, off.bs, off.clip]).toEqual(['18px', '18px', '1px', 'solid', 'none']);
      expect(off.radius).toBe(kind === 'single' ? '50%' : '3px');
      await row.locator('input').check({ force: true });
      const on = await read();
      expect(on.clip).not.toBe('none');
    });

    test('the full-row keyboard focus outline is kept, and the row does not move when focused', async ({ page }) => {
      await open(page, kind);
      const before = await geometry(page);
      await tabToOptions(page);
      const m = await page.evaluate(() => {
        const row = document.querySelector('.io-list .io-option:has(input:focus-visible)') as HTMLElement | null;
        if (!row) return null;
        const cs = getComputedStyle(row);
        return { w: cs.outlineWidth, style: cs.outlineStyle, offset: cs.outlineOffset };
      });
      expect(m).toEqual({ w: '3px', style: 'solid', offset: '2px' });
      expect(await geometry(page)).toEqual(before);
    });

    test('dark mode and forced colors keep a visible drawn control', async ({ page }) => {
      await open(page, kind);
      await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
      const row = page.locator('.io-list .io-option').first();
      const dark = await row.evaluate((el) => getComputedStyle(el, '::before').borderTopColor);
      expect(dark).toBe('rgb(154, 154, 154)');
      await page.emulateMedia({ forcedColors: 'active' });
      const forced = await row.evaluate((el) => ({ s: getComputedStyle(el, '::before').borderTopStyle, w: getComputedStyle(el, '::before').borderTopWidth }));
      expect(forced).toEqual({ s: 'solid', w: '1px' });
    });
  });
}

test('single answer: arrow keys move the selection through the radio group, selecting like a native radio group', async ({ page }) => {
  await open(page, 'single');
  await tabToOptions(page);
  await expect(page.locator('.io-list input').first()).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('.io-list input').nth(1)).toBeFocused();
  await expect(page.locator('.io-list input').nth(1)).toBeChecked();
  await expect(page.locator('.io-list input').first()).not.toBeChecked(); // radios are mutually exclusive
});

test('multiple answer: Tab moves between checkboxes and Space toggles each one independently', async ({ page }) => {
  await open(page, 'multi');
  await tabToOptions(page);
  await page.keyboard.press('Space'); // One
  await expect.poll(() => page.evaluate(() => document.querySelectorAll<HTMLInputElement>('.io-list input:checked').length)).toBe(1);
  await page.waitForTimeout(600); // the verdict round trip re-renders the list: let it settle before moving on
  await page.keyboard.press('Tab');
  await expect(page.locator('.io-list input').nth(1)).toBeFocused();
  await page.keyboard.press('Space'); // Two (a wrong pick: the question stays open, so the boxes stay enabled)
  const read = () => page.evaluate(() => Array.from(document.querySelectorAll<HTMLInputElement>('.io-list input')).map((i) => i.checked));
  await expect.poll(read).toEqual([true, true, false, false]); // the verdict round trip settles first
  await page.waitForTimeout(600);
  await expect(page.locator('.io-list input').nth(1)).toBeFocused();
  await page.keyboard.press('Space'); // toggles Two back off, independently of One
  await expect.poll(read).toEqual([true, false, false, false]);
});

test('disabled (a resolved question): the inputs are disabled, the dimmed control is drawn and the cursor is honest, geometry unchanged', async ({ page }) => {
  await open(page, 'single');
  const before = await geometry(page);
  await page.locator('.io-list .io-option', { hasText: 'Alpha' }).locator('input').check({ force: true });
  await expect(page.locator('.io-list input').first()).toBeDisabled();
  const m = await page.evaluate(() => {
    const row = document.querySelector('.io-list .io-option') as HTMLElement;
    return { cursor: getComputedStyle(row.querySelector('input')!).cursor, border: getComputedStyle(row, '::before').borderTopColor, allDisabled: Array.from(document.querySelectorAll<HTMLInputElement>('.io-list input')).every((i) => i.disabled) };
  });
  expect(m.allDisabled).toBe(true);
  expect(m.cursor).toBe('default');
  expect(m.border).toBe('rgb(143, 143, 143)'); // disabled + checked
  const after = await geometry(page);
  expect(after.map((o) => o.input.map((v) => Math.round(v)))).toEqual(before.map((o) => o.input.map((v) => Math.round(v))));
});
