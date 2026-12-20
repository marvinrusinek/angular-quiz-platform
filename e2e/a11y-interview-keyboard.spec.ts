import { test, expect, Page } from '@playwright/test';
import { quizData, findQuestionIn, isCorrect, norm } from './helpers';
import { expectSubmitDialogActionsReady, expectSubmitDialogClosed, expectSubmitDialogOpen, submitDialog } from './support/submit-dialog';

/**
 * Full keyboard-only Interview flow: Builder -> Session -> Results -> Export
 * Report, with no .click() anywhere.
 *
 * An earlier attempt at this test pressed Enter on every focused control,
 * including the Quick Setup / Difficulty chips. Those chips are REAL native
 * `<input type="radio">` elements inside a `<form (submit)="...startInterview()">`
 * (see build-your-interview.component.html's own comment: "The native event
 * keeps Enter-to-submit working"). Pressing Enter while a radio has focus
 * submits the nearest form in every browser — it triggered startInterview()
 * before Topics/Count were configured, which is what actually broke that
 * attempt. It was a test-script defect, not a product one: fixed here by
 * using the correct native keys per control —
 *   - radio chips (Quick Setup, Difficulty): Tab enters the group ONCE
 *     (landing on whichever is checked, or the first if none is); ArrowRight
 *     moves AND selects within the group. Enter is never sent to a radio.
 *   - checkboxes (Topics): each is its own Tab stop; Space toggles it.
 *   - real `<button type="button">` (Select All, count chips, io-option,
 *     pg-next, show-results-btn): Enter/Space both safely activate them.
 *   - the actual `<button type="submit" class="start-interview-btn">`:
 *     Enter here is the intended submit action.
 */

/**
 * Assessment Integrity Mode (a separate, pre-existing feature — see
 * assessment-integrity.service.ts) can pop its "Assessment focus lost" dialog
 * if the page's window blurs, which can happen running headless under heavy
 * background automation even with no real external focus change. It is
 * unrelated to this a11y fix; dismiss it the same way a real keyboard user
 * would (its "Return to Assessment" button is `cdkFocusInitial`, so Enter
 * dismisses it the instant it opens) rather than let it block the flow.
 * Checked on every tabUntil iteration since it can appear unpredictably
 * between any two keystrokes, not just at fixed call sites.
 */
async function dismissIntegrityDialogIfPresent(page: Page): Promise<boolean> {
  const dialog = page.getByRole('heading', { name: 'Assessment focus lost' });
  // Target the dialog's own button directly (`.press('Enter')` focuses it
  // first) rather than blindly sending Enter to "whatever currently has
  // focus": MatDialog's cdkFocusInitial trap can lag its DOM insertion by a
  // tick, and a blind Enter in that gap can land on the PAGE's own focused
  // control instead (observed: it hit the session's "Enter Full Screen"
  // button, which then caused repeated fullscreen enter/exit cycles — each
  // one its own integrity event — compounding the problem instead of
  // clearing it). Not asserting it stays closed: under heavy background
  // load the window blur/visibilitychange that opens it can repeat — the
  // caller (tabUntil) does not count a dismiss against its own retry budget
  // so a flurry of these never by itself exhausts a Tab search.
  if (await dialog.isVisible().catch(() => false)) {
    await page.getByRole('button', { name: 'Return to Assessment' }).press('Enter');
    await page.waitForTimeout(100);
    return true;
  }
  return false;
}

async function tabUntil(page: Page, predicate: () => Promise<boolean>, maxPresses = 60, key: 'Tab' | 'Shift+Tab' = 'Tab'): Promise<void> {
  let presses = 0;
  // A dialog dismiss doesn't advance Tab order and isn't a failed search
  // attempt, so it's retried without spending the Tab-press budget — a
  // flurry of reopens (observed under heavy background load) would
  // otherwise exhaust maxPresses without this search ever truly failing.
  let dismissals = 0;
  const maxDismissals = maxPresses * 3;
  while (presses < maxPresses) {
    if (await dismissIntegrityDialogIfPresent(page)) {
      dismissals++;
      if (dismissals > maxDismissals) {
        throw new Error(`Assessment Integrity dialog reopened ${dismissals} times without this Tab search ever proceeding`);
      }
      continue;
    }
    if (await predicate()) return;
    await page.keyboard.press(key);
    presses++;
  }
  const diag = await page.evaluate(() => ({
    url: location.href,
    progress: document.querySelector('.interview-progress')?.textContent?.trim(),
    answered: document.querySelector('.ai-answered-count, [class*="answered"]')?.textContent?.trim(),
    activeTag: document.activeElement?.tagName,
    activeText: (document.activeElement?.textContent || '').trim().slice(0, 80),
    activeAria: document.activeElement?.getAttribute('aria-label'),
  }));
  console.log('TABUNTIL TIMEOUT DIAG:', JSON.stringify(diag));
  throw new Error(`Condition not met within ${maxPresses} Tab presses`);
}

/** Every real key-activation goes through here: dismiss the (unrelated, load-dependent) integrity dialog first if it reopened right before this exact keystroke. */
async function pressKey(page: Page, key: string): Promise<void> {
  await dismissIntegrityDialogIfPresent(page);
  await page.keyboard.press(key);
}

/**
 * Build Your Interview is operated with TOGGLE BUTTONS, not radios (a native radio set makes Narrator add "1 of 4"): Quick Setup
 * (Custom, Junior, Mid-Level, Senior), Difficulty (Beginner, Intermediate, Advanced, Mixed) and the question counts are plain
 * <button type="button"> chips whose selected state is aria-pressed. Every chip is its own Tab stop, in DOM order; Space and Enter
 * both activate; selecting a difficulty or preset releases the previous one (exactly one pressed per group). The topics, count
 * chips and Start stay disabled (not focusable) until a difficulty and at least one topic are chosen.
 */
type ChipFocus = { tag: string | undefined; text: string; pressed: string | null; group: string };

async function focusedChip(page: Page): Promise<ChipFocus> {
  return page.evaluate(() => {
    const a = document.activeElement as HTMLElement | null;
    const host = a?.closest('.quick-setup, [role="group"][aria-label]');
    const group = host?.classList.contains('quick-setup') ? 'Quick Setup' : host?.getAttribute('aria-label') ?? '';
    return { tag: a?.tagName, text: (a?.textContent || '').trim(), pressed: a?.getAttribute('aria-pressed') ?? null, group };
  });
}

/** The chip labels of one group that are currently pressed (aria-pressed="true"). */
async function pressedChips(page: Page, group: 'Quick Setup' | 'Difficulty'): Promise<string[]> {
  return page.evaluate((g) => {
    const root = g === 'Quick Setup' ? document.querySelector('.quick-setup') : document.querySelector('[role="group"][aria-label="Difficulty"]');
    return Array.from(root?.querySelectorAll('button[aria-pressed="true"]') ?? []).map((b) => (b.textContent || '').trim());
  }, group);
}

/** Tab (a real key press) `n` times and return what each press landed on. */
async function tabThrough(page: Page, n: number): Promise<ChipFocus[]> {
  const out: ChipFocus[] = [];
  for (let i = 0; i < n; i++) {
    await pressKey(page, 'Tab');
    out.push(await focusedChip(page));
  }
  return out;
}

/**
 * Keyboard-only setup of the builder through to a chosen difficulty: Tab to "Custom" (pressed by default), Tab past the three role
 * presets (verified in order), land on "Beginner" (focused, NOT pressed), and press Space to select it.
 */
async function selectBeginnerByKeyboard(page: Page): Promise<void> {
  await tabUntil(page, async () => {
    const c = await focusedChip(page);
    return c.group === 'Quick Setup' && c.text === 'Custom';
  });
  const custom = await focusedChip(page);
  expect(custom).toMatchObject({ tag: 'BUTTON', text: 'Custom', pressed: 'true', group: 'Quick Setup' }); // the default selection
  expect(await pressedChips(page, 'Quick Setup')).toEqual(['Custom']);

  // The real Tab order: the three role presets (none pressed), then the Difficulty group starting at Beginner.
  const order = await tabThrough(page, 4);
  expect(order.map((c) => c.text)).toEqual(['Junior', 'Mid-Level', 'Senior', 'Beginner']);
  expect(order.map((c) => c.group)).toEqual(['Quick Setup', 'Quick Setup', 'Quick Setup', 'Difficulty']);
  expect(order.every((c) => c.tag === 'BUTTON' && c.pressed === 'false')).toBe(true);
  expect(await pressedChips(page, 'Difficulty')).toEqual([]); // nothing selected until a key is pressed

  await pressKey(page, 'Space'); // Space activates a button
  // aria-pressed follows a signal, so it is read with polling (a one-shot read right after the key can run before the re-render).
  await expect.poll(() => focusedChip(page)).toMatchObject({ text: 'Beginner', pressed: 'true' });
  await expect.poll(() => pressedChips(page, 'Difficulty')).toEqual(['Beginner']);
}

test.describe('Full keyboard-only Interview flow', () => {
  test('Builder -> Session -> Results -> Export Report, keyboard only', async ({ page }) => {
    test.setTimeout(180_000);
    await page.goto('/interview');
    await page.locator('.chip:has-text("Beginner")').first().waitFor({ state: 'visible' });

    // Builder (toggle buttons with aria-pressed): Custom -> presets -> Difficulty, in the real Tab order, ending with Beginner
    // selected by Space.
    await selectBeginnerByKeyboard(page);

    // Enter activates too, and a difficulty is single-select: Enter on Intermediate presses it and releases Beginner.
    await pressKey(page, 'Tab');
    expect(await focusedChip(page)).toMatchObject({ text: 'Intermediate', pressed: 'false', group: 'Difficulty' });
    await pressKey(page, 'Enter');
    await expect.poll(() => focusedChip(page)).toMatchObject({ text: 'Intermediate', pressed: 'true' });
    await expect.poll(() => pressedChips(page, 'Difficulty')).toEqual(['Intermediate']);

    // Topics: reach "Select All" (a real button, Enter is safe) via Tab.
    const boxes = page.locator('.topic-check input[type="checkbox"]');
    await expect(boxes.first()).toBeVisible();
    await tabUntil(page, async () => page.evaluate(() => (document.activeElement?.textContent || '').trim() === 'Select All'));
    await pressKey(page, 'Enter');
    await expect(boxes.first()).toBeChecked();

    // Question count: a real <button>, Enter is safe.
    await tabUntil(page, async () => page.evaluate(() => (document.activeElement?.textContent || '').trim() === '10'));
    await pressKey(page, 'Enter');
    await expect.poll(() => focusedChip(page)).toMatchObject({ text: '10', pressed: 'true', group: 'Number of questions' });

    // Start Interview: the actual submit button — Enter is the intended action.
    await tabUntil(page, async () => page.evaluate(() => (document.activeElement as HTMLElement)?.classList?.contains('start-interview-btn')));
    await expect(page.locator('.start-interview-btn')).toBeEnabled();
    await pressKey(page, 'Enter');
    await page.waitForURL(/\/interview\/session\/[^/?#]+/, { timeout: 20_000 });
    await expect(page.locator('.interview-question-box')).toBeVisible();

    // Answer all 10 questions via keyboard only (Tab to the option, Space,
    // Tab to Next, Enter — io-option/pg-next are real buttons).
    for (let i = 1; i <= 10; i++) {
      await dismissIntegrityDialogIfPresent(page);
      await tabUntil(page, async () => page.evaluate(() => (document.activeElement as HTMLElement)?.closest('.io-option') !== null));
      // The ring is drawn on the option row that contains the focused input (.io-option:has(input:focus-visible)).
      const optionOutline = await page.evaluate(() => getComputedStyle((document.activeElement as Element).closest('.io-option') as Element).outlineStyle);
      expect(optionOutline).not.toBe('none'); // visible focus on the option itself
      await pressKey(page, 'Space');
      await expect(page.locator('.io-option').first()).toHaveClass(/io-selected/);
      if (i < 10) {
        await dismissIntegrityDialogIfPresent(page);
        // Navigation is disabled (and so out of the Tab order) while the answer is being saved: wait for that to finish.
        await expect(page.locator('.pg-next')).toBeEnabled();
        await tabUntil(page, async () => page.evaluate(() => (document.activeElement as HTMLElement)?.classList?.contains('pg-next')));
        await pressKey(page, 'Enter');
        await expect(page.locator('.interview-progress')).toContainText(`Question ${i + 1}`);
      }
    }

    // Submit: Show Results -> confirmation dialog -> Submit Assessment, all
    // real buttons, Enter is safe throughout.
    await dismissIntegrityDialogIfPresent(page);
    // Navigation is disabled (and so out of the Tab order) while the answer is being saved: wait for that to finish.
    await expect(page.locator('.show-results-btn')).toBeEnabled();
    await tabUntil(page, async () => page.evaluate(() => (document.activeElement as HTMLElement)?.classList?.contains('show-results-btn')));
    await pressKey(page, 'Enter');
    await expectSubmitDialogOpen(page);
    // Two elements share this text now: the page's own (disabled-looking)
    // button behind the dialog, and the dialog's real confirm button — the
    // same ambiguity interview-report.spec.ts's helper disambiguates with
    // `.last()`. `.press('Enter')` focuses this exact element first, so it's
    // still a real keyboard activation, just an unambiguous one.
    await dismissIntegrityDialogIfPresent(page);
    await expectSubmitDialogActionsReady(page);
    await submitDialog(page).getByRole('button', { name: 'Submit Assessment' }).press('Enter');
    await page.waitForURL(/\/interview\/results\/[^/?#]+/, { timeout: 20_000 });

    // Results: Export Report reachable, visible focus, Enter opens it.
    await tabUntil(page, async () => page.evaluate(() => (document.activeElement?.textContent || '').trim() === 'Export Report'));
    const exportOutline = await page.evaluate(() => getComputedStyle(document.activeElement as Element).outlineStyle);
    expect(exportOutline).not.toBe('none');
    await pressKey(page, 'Enter');
    await page.waitForURL(/\/interview\/report\/[^/?#]+/, { timeout: 20_000 });

    // Export Report: heading receives focus automatically on route arrival
    // (already covered by interview-report.spec.ts's click-driven flow; this
    // confirms it's also true for a keyboard-only arrival).
    await expect(page.getByRole('heading', { level: 1, name: 'Interview Report' })).toBeFocused();
    await expect(page.locator('article.rv-item')).toHaveCount(10);

    // Back to Results via keyboard, closing the loop.
    await tabUntil(page, async () => page.evaluate(() => (document.activeElement?.textContent || '').trim() === 'Back to Results'));
    await pressKey(page, 'Enter');
    await page.waitForURL(/\/interview\/results\/[^/?#]+/, { timeout: 20_000 });

    console.log('FULL KEYBOARD-ONLY INTERVIEW FLOW: Builder -> Session -> Results -> Export Report -> Results, no mouse used');
  });
});

/**
 * Review Answers (embedded in Results, toggled open by the "Review Answers"
 * button — see interview-results.component.html — not a separate route) with
 * all three outcomes: correct, incorrect, and unanswered. Interview options
 * are shuffled at render (see array-utils.ts's one shared shuffleArray, used
 * by both Topic Quiz and Interview Mode), so the correct/incorrect option for
 * each question is resolved by matching the rendered option TEXT against the
 * same synthetic bank the backend serves — never a hardcoded index.
 */
function findQuestionAcrossTopics(headingText: string): any {
  for (const quiz of quizData) {
    const q = findQuestionIn(quiz, headingText);
    if (q) return q;
  }
  return null;
}

/**
 * Answers (or adds to) the CURRENT question via keyboard, picking an option
 * whose visible text matches a correct (wantCorrect=true) or incorrect
 * (false) option from the bank. For a correct pick on a multi-select
 * question every correct option is selected; for incorrect, one wrong pick
 * is enough to miss the exact required set.
 */
/** Reads the text + checked state of the .io-option containing the CURRENTLY focused .io-input, or null if focus isn't on one. */
async function focusedOptionState(page: Page): Promise<{ text: string; checked: boolean } | null> {
  return page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    if (!el || !el.classList.contains('io-input')) return null;
    const option = el.closest('.io-option');
    const input = option?.querySelector('.io-input') as HTMLInputElement | null;
    const text = (option?.querySelector('.io-text')?.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
    return { text, checked: !!input?.checked };
  });
}

/**
 * Answers (or adds to) the CURRENT question via keyboard, picking option(s)
 * whose visible text match a correct (wantCorrect=true) or incorrect
 * (false) entry from the bank. Single-select questions render native
 * `<input type="radio" name="interview-answer">` — ALL sharing that one
 * name, so (same native-grouping behavior as the Topic Quiz and the
 * builder's Difficulty/Quick-Setup chips) Tab enters the group only ONCE,
 * landing on whichever is checked or the first if none is; ArrowDown both
 * moves AND selects within it. Multi-select renders independent checkboxes,
 * each its own Tab stop, Space toggles. The type is read off the first
 * reached input rather than assumed.
 */
/**
 * `fromMarkForReview`: focus is on "Mark for Review", which is the LAST control in the page's Tab order (the options come before it). A
 * keyboard user gets back to the options with Shift+Tab; tabbing forward would leave the page (and trigger the Assessment Integrity
 * focus-lost warning). Shift+Tab is used until the FIRST option is focused, then the normal forward flow below applies.
 */
async function answerQuestionViaKeyboard(page: Page, wantCorrect: boolean, fromMarkForReview = false): Promise<void> {
  const headingText = (await page.locator('.interview-question-box h3').first().textContent()) ?? '';
  const q = findQuestionAcrossTopics(headingText);
  if (!q) throw new Error(`No synthetic-bank match for interview question heading: "${headingText}"`);
  const wantedTexts = (q.options as any[]).filter((o) => isCorrect(o) === wantCorrect).map((o: any) => norm(o.text));
  if (wantedTexts.length === 0) {
    throw new Error(`Question has no ${wantCorrect ? 'correct' : 'incorrect'} option to pick: "${headingText}"`);
  }

  if (fromMarkForReview) {
    await tabUntil(
      page,
      async () => page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null;
        return !!el?.classList?.contains('io-input') && el.closest('.io-option') === document.querySelector('.io-option');
      }),
      60,
      'Shift+Tab'
    );
  } else {
    await tabUntil(page, async () => page.evaluate(() => (document.activeElement as HTMLElement)?.classList?.contains('io-input') ?? false));
  }
  const inputType = await page.evaluate(() => (document.activeElement as HTMLInputElement)?.type);

  if (inputType === 'radio') {
    // One Tab stop total for the whole group — cycle with ArrowDown, which
    // selects as it moves, until the focused option's text is wanted.
    for (let i = 0; i < 10; i++) {
      const state = await focusedOptionState(page);
      if (state && wantedTexts.includes(state.text)) {
        if (!state.checked) await pressKey(page, 'Space'); // select the focused-but-not-yet-selected match
        await page.waitForTimeout(150); // let the answer-save settle (Next stays disabled, hence untabbable, until it does)
        return;
      }
      await pressKey(page, 'ArrowDown'); // moves AND selects the next option — re-checked against wantedTexts next loop
    }
    throw new Error(`Could not reach a wanted (${wantCorrect ? 'correct' : 'incorrect'}) radio option for: "${headingText}"`);
  }

  // Checkbox group: each option is its own independent Tab stop.
  const picksNeeded = wantCorrect ? wantedTexts.length : 1;
  for (let picked = 0; picked < picksNeeded; picked++) {
    await tabUntil(page, async () => {
      const state = await focusedOptionState(page);
      return !!state && !state.checked && wantedTexts.includes(state.text);
    });
    await pressKey(page, 'Space');
    await page.waitForTimeout(150); // let the answer-save settle before the next pick/Tab search
  }
}

test.describe('Interview Review — all three outcomes, keyboard only', () => {
  for (const vp of [
    { width: 1280, height: 900, label: 'desktop' },
    { width: 375, height: 667, label: '375w' },
  ]) {
    for (const theme of ['light', 'dark'] as const) {
      test(`Builder -> Session -> Results -> Review -> Results -> Export Report, keyboard only (${theme}, ${vp.label})`, async ({ page }) => {
        test.setTimeout(240_000);
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto('/interview');
        await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);
        await page.locator('.chip:has-text("Beginner")').first().waitFor({ state: 'visible' });

        // Builder (toggle buttons with aria-pressed): Custom -> presets -> Difficulty, ending with Beginner selected by Space. Until a
        // difficulty is chosen the Topics section stays disabled ("Select a difficulty to choose topics").
        await selectBeginnerByKeyboard(page);

        const boxes = page.locator('.topic-check input[type="checkbox"]');
        await expect(boxes.first()).toBeVisible();
        await tabUntil(page, async () => page.evaluate(() => (document.activeElement?.textContent || '').trim() === 'Select All'));
        await pressKey(page, 'Enter');
        await expect(boxes.first()).toBeChecked();

        await tabUntil(page, async () => page.evaluate(() => (document.activeElement?.textContent || '').trim() === '10'));
        await pressKey(page, 'Enter');

        await tabUntil(page, async () => page.evaluate(() => (document.activeElement as HTMLElement)?.classList?.contains('start-interview-btn')));
        await pressKey(page, 'Enter');
        await page.waitForURL(/\/interview\/session\/[^/?#]+/, { timeout: 20_000 });
        await expect(page.locator('.interview-question-box')).toBeVisible();

        // Q1: flag it ("Mark for Review" — a real button, Enter is safe, and
        // per the component's own doc comment never answers/scores anything),
        // then answer correctly. Its textContent also carries the mat-icon's
        // own ligature text ("outlined_flag") before the visible label, so
        // this matches by tag + substring rather than an exact string.
        await tabUntil(page, async () =>
          page.evaluate(() => {
            const el = document.activeElement as HTMLElement | null;
            return el?.tagName === 'BUTTON' && (el.textContent || '').includes('Mark for Review');
          }),
        );
        await pressKey(page, 'Enter');
        await answerQuestionViaKeyboard(page, true, true);
        await expect(page.locator('.pg-next')).toBeEnabled({ timeout: 10_000 });
        // Navigation is disabled (and so out of the Tab order) while the answer is being saved: wait for that to finish.
        await expect(page.locator('.pg-next')).toBeEnabled();
        await tabUntil(page, async () => page.evaluate(() => (document.activeElement as HTMLElement)?.classList?.contains('pg-next')));
        await pressKey(page, 'Enter');
        await expect(page.locator('.interview-progress')).toContainText('Question 2');

        // Q2 correct, Q3-4 incorrect, Q5 left unanswered (skipped via the
        // paginator), Q6 correct, Q7 incorrect, Q8 correct, Q9 incorrect, Q10
        // (last question, no Next button) left unanswered.
        const plan: Array<'correct' | 'incorrect' | 'skip'> = [
          'correct', 'incorrect', 'incorrect', 'skip', 'correct', 'incorrect', 'correct', 'incorrect', 'skip',
        ];
        for (let i = 0; i < plan.length; i++) {
          const questionNum = i + 2; // plan[0] is Q2
          const step = plan[i];
          if (step !== 'skip') {
            await answerQuestionViaKeyboard(page, step === 'correct');
          }
          const isLast = questionNum === 10;
          if (!isLast) {
            if (step === 'skip') {
              // Jump past the unanswered question via its own precise,
              // unambiguous paginator button (Next stays disabled here).
              await dismissIntegrityDialogIfPresent(page);
              await page.getByRole('button', { name: new RegExp(`^Go to question ${questionNum + 1},`) }).press('Enter');
            } else {
              // Next stays disabled (hence untabbable) until the just-saved
              // answer registers — wait for that explicitly rather than a
              // fixed delay, which a differently-themed render's extra
              // repaint cost can occasionally outrun.
              await expect(page.locator('.pg-next')).toBeEnabled({ timeout: 10_000 });
              // Navigation is disabled (and so out of the Tab order) while the answer is being saved: wait for that to finish.
              await expect(page.locator('.pg-next')).toBeEnabled();
              await tabUntil(page, async () => page.evaluate(() => (document.activeElement as HTMLElement)?.classList?.contains('pg-next')));
              await pressKey(page, 'Enter');
            }
            await expect(page.locator('.interview-progress')).toContainText(`Question ${questionNum + 1}`);
          }
        }

        // Submit with 2 unanswered — the confirmation dialog permits it.
        await dismissIntegrityDialogIfPresent(page);
        // Navigation is disabled (and so out of the Tab order) while the answer is being saved: wait for that to finish.
        await expect(page.locator('.show-results-btn')).toBeEnabled();
        await tabUntil(page, async () => page.evaluate(() => (document.activeElement as HTMLElement)?.classList?.contains('show-results-btn')));
        await pressKey(page, 'Enter');
        await expectSubmitDialogOpen(page);
        // The dialog's statistics: the visible "Unanswered" label (its exposed Narrator copy, "Unanswered, 2", is a second element with the
        // same text, so the label is addressed by its own tag).
        await expect(submitDialog(page).locator('dt', { hasText: 'Unanswered' })).toBeVisible();
        await dismissIntegrityDialogIfPresent(page);
        await expectSubmitDialogActionsReady(page);
    await submitDialog(page).getByRole('button', { name: 'Submit Assessment' }).press('Enter');
        await page.waitForURL(/\/interview\/results\/[^/?#]+/, { timeout: 20_000 });

        const resultsScore = (await page.locator('.score-pct').innerText()).trim();

        // ── Enter Review from Results, via keyboard ──────────────────────
        await tabUntil(page, async () => page.evaluate(() => (document.activeElement?.textContent || '').trim() === 'Review Answers'));
        const reviewToggleOutline = await page.evaluate(() => getComputedStyle(document.activeElement as Element).outlineStyle);
        expect(reviewToggleOutline).not.toBe('none'); // visible focus before activating it
        await pressKey(page, 'Enter');
        await expect(page.locator('aqp-interview-review')).toBeVisible();
        await expect(page.getByRole('button', { name: 'Hide Review' })).toBeVisible();

        // Focus management (fixed — see interview-results.component.ts):
        // activating "Review Answers" moves focus to the Review heading, a
        // programmatically-focused (tabindex="-1") stable landing point, not
        // <body>. The toggle button itself is now ONE stable element across
        // the open/close toggle (no @if/@else swap), so a focused trigger is
        // never destroyed out from under the user — exercised directly by
        // 'Interview Review focus management (fix regression)' below.
        await expect(page.locator('#interview-review-heading')).toBeFocused();
        const postToggleFocusTag = await page.evaluate(() => document.activeElement?.tagName);
        expect(postToggleFocusTag).not.toBe('BODY');

        // ── Filter toolbar: Angular Aria's ngToolbar (@angular/aria/toolbar,
        // a framework primitive, not a native radiogroup). Tab enters it
        // ONCE, landing on whichever is selected ("All" by default).
        // ArrowRight/ArrowLeft only MOVE focus (roving tabindex) — selection
        // is reported "on click/Enter/Space" per the component's own doc
        // comment on onFilterToolbarChange, so each move needs a following
        // Enter to actually activate it. Getting this wrong (assuming arrow
        // alone selects, like a native radiogroup) was caught by this test's
        // own aria-checked assertion staying false. DOM order (REVIEW_FILTERS):
        // All, Incorrect, Unanswered, Correct, Flagged — asserted explicitly
        // at each step rather than assumed. ──
        await tabUntil(page, async () => page.evaluate(() => (document.activeElement as HTMLElement)?.classList?.contains('rv-filter')));
        const allFilterOutline = await page.evaluate(() => getComputedStyle(document.activeElement as Element).outlineStyle);
        expect(allFilterOutline).not.toBe('none');
        let activeFilterLabel = await page.evaluate(() => document.activeElement?.getAttribute('aria-label') || '');
        expect(activeFilterLabel.startsWith('All')).toBe(true);
        await expect(page.locator('article.rv-item')).toHaveCount(10);

        await pressKey(page, 'ArrowRight'); // -> focus Incorrect (not yet selected)
        activeFilterLabel = await page.evaluate(() => document.activeElement?.getAttribute('aria-label') || '');
        expect(activeFilterLabel.startsWith('Incorrect')).toBe(true);
        await pressKey(page, 'Enter'); // -> select it
        await expect.poll(() => page.evaluate(() => document.activeElement?.getAttribute('aria-checked'))).toBe('true');
        await expect(page.locator('article.rv-item')).toHaveCount(4);

        await pressKey(page, 'ArrowRight'); // -> focus Unanswered
        await pressKey(page, 'Enter'); // -> select it
        activeFilterLabel = await page.evaluate(() => document.activeElement?.getAttribute('aria-label') || '');
        expect(activeFilterLabel.startsWith('Unanswered')).toBe(true);
        await expect(page.locator('article.rv-item')).toHaveCount(2);
        await expect(page.locator('.rv-unanswered')).toHaveCount(2);

        await pressKey(page, 'ArrowRight'); // -> focus Correct
        await pressKey(page, 'Enter'); // -> select it
        activeFilterLabel = await page.evaluate(() => document.activeElement?.getAttribute('aria-label') || '');
        expect(activeFilterLabel.startsWith('Correct')).toBe(true);
        await expect(page.locator('article.rv-item')).toHaveCount(4);

        await pressKey(page, 'ArrowRight'); // -> focus Flagged — exactly Q1, which this run flagged
        await pressKey(page, 'Enter'); // -> select it
        activeFilterLabel = await page.evaluate(() => document.activeElement?.getAttribute('aria-label') || '');
        expect(activeFilterLabel.startsWith('Flagged')).toBe(true);
        await expect(page.locator('article.rv-item')).toHaveCount(1);
        await expect(page.locator('.rv-flag-badge')).toHaveCount(1);

        // ArrowLeft navigates backward through the same order (Space selects
        // here instead of Enter, to prove both activation keys work), landing
        // back on "All": question text, submitted answers, correct answers,
        // and explanations are present without any mouse interaction —
        // confirmed across every item, not just one.
        await pressKey(page, 'ArrowLeft'); // -> focus Correct
        await pressKey(page, 'ArrowLeft'); // -> focus Unanswered
        await pressKey(page, 'ArrowLeft'); // -> focus Incorrect
        await pressKey(page, 'ArrowLeft'); // -> focus All
        await pressKey(page, 'Space'); // -> select it
        activeFilterLabel = await page.evaluate(() => document.activeElement?.getAttribute('aria-label') || '');
        expect(activeFilterLabel.startsWith('All')).toBe(true);

        const items = page.locator('article.rv-item');
        await expect(items).toHaveCount(10);
        // Each article carries its status as a class directly
        // ([class]="'rv-status-' + item.status" in the component's own
        // template) — read that rather than pattern-match the rendered text.
        const statuses = await items.evaluateAll((els) =>
          els.map((e) => {
            if (e.classList.contains('rv-status-correct')) return 'correct';
            if (e.classList.contains('rv-status-incorrect')) return 'incorrect';
            return 'unanswered';
          }),
        );
        expect(statuses.filter((s) => s === 'correct').length).toBe(4);
        expect(statuses.filter((s) => s === 'incorrect').length).toBe(4);
        expect(statuses.filter((s) => s === 'unanswered').length).toBe(2);
        await expect(page.locator('.rv-explanation').first()).toBeVisible();
        await expect(page.locator('.rv-correct-summary').first()).toBeVisible();

        // ── Light/dark + narrow-viewport checks on the opened review ──────
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        expect(overflow).toBeLessThanOrEqual(2); // no horizontal overflow from the review content/filters
        const filterToolbarClip = await page.evaluate(() => {
          const el = document.querySelector('.rv-filters-toolbar');
          if (!el) return null;
          const r = el.getBoundingClientRect();
          return { right: r.right, left: r.left, viewportWidth: window.innerWidth };
        });
        expect(filterToolbarClip).not.toBeNull();
        expect(filterToolbarClip!.right).toBeLessThanOrEqual(filterToolbarClip!.viewportWidth + 2);
        // The floating scroll-down "elevator" is a fixed element on this long
        // page — confirm it doesn't sit on top of the filter toolbar.
        const elevatorOverlap = await page.evaluate(() => {
          const toolbar = document.querySelector('.rv-filters-toolbar')?.getBoundingClientRect();
          const elevator = document.querySelector('aqp-scroll-down-indicator')?.getBoundingClientRect();
          if (!toolbar || !elevator) return false;
          return !(elevator.left > toolbar.right || elevator.right < toolbar.left || elevator.top > toolbar.bottom || elevator.bottom < toolbar.top);
        });
        expect(elevatorOverlap).toBe(false);

        // ── Review navigation must not change the submitted result ───────
        await expect(page.locator('.rv-summary__correct')).toHaveText('4');
        await expect(page.locator('.rv-summary__incorrect')).toHaveText('4');
        await expect(page.locator('.rv-summary__unanswered')).toHaveText('2');

        // ── Hide Review (back to the base Results view), via keyboard ─────
        await tabUntil(page, async () => page.evaluate(() => (document.activeElement?.textContent || '').trim() === 'Hide Review'));
        await pressKey(page, 'Enter');
        await expect(page.locator('aqp-interview-review')).toBeHidden();
        await expect(page.locator('.score-pct')).toHaveText(resultsScore); // unchanged by opening/filtering/closing review

        // ── Reach Export Report from here, via keyboard ───────────────────
        await tabUntil(page, async () => page.evaluate(() => (document.activeElement?.textContent || '').trim() === 'Export Report'));
        const exportOutline2 = await page.evaluate(() => getComputedStyle(document.activeElement as Element).outlineStyle);
        expect(exportOutline2).not.toBe('none');
        await pressKey(page, 'Enter');
        await page.waitForURL(/\/interview\/report\/[^/?#]+/, { timeout: 20_000 });
        await expect(page.getByRole('heading', { level: 1, name: 'Interview Report' })).toBeFocused();
        // The report shows the SAME finalized result Review/Results computed.
        const reportSummary = await page.locator('.rp-summary > div').evaluateAll((els) =>
          Object.fromEntries(els.map((e) => [e.querySelector('dt')!.textContent!.trim(), e.querySelector('dd')!.textContent!.trim()])),
        );
        expect(reportSummary['Correct']).toBe('4');
        expect(reportSummary['Incorrect']).toBe('4');
        expect(reportSummary['Unanswered']).toBe('2');

        console.log(`REVIEW KEYBOARD FLOW (${theme}, ${vp.label}): COMPLETE — all three outcomes verified, no mouse used`);
      });
    }
  }
});

/**
 * Focused regression coverage for the Review focus-management fix
 * (interview-results.component.ts/.html/.scss): opening Review used to
 * destroy the focused "Review Answers" button (an @if/@else element swap)
 * and drop focus to <body>. Fixed by consolidating to one stable button
 * element and moving focus explicitly — to the Review heading on open, back
 * to the trigger on close — via an effect()+afterNextRender(), not a timeout.
 *
 * Reuses the full keyboard-only flow above for the "every outcome, every
 * theme/width, deep filter interaction" coverage; these tests use a FAST
 * mouse-driven setup (not the subject under test — the toggle itself is
 * still exercised via keyboard) to reach Results, per instructions not to
 * duplicate the full Interview setup.
 */
/**
 * Submit dialog focus management — NEW coverage, not a regression fix. An
 * accessibility audit of Interview Mode found this already works (Material's
 * own MatDialog focus trap/restore, per the dialog component's own doc
 * comment — no custom focus code exists for it anywhere in app code), but no
 * e2e test previously exercised the Cancel path at all. Locks in what was
 * already correct but unverified.
 */
test.describe('Interview Submit dialog focus management (new coverage)', () => {
  async function reachSubmitDialog(page: Page, count = 10): Promise<void> {
    await page.goto('/interview');
    await page.locator('.chip:has-text("Beginner")').first().click();
    const boxes = page.locator('.topic-check input[type="checkbox"]');
    await expect(boxes.first()).toBeVisible();
    await page.locator('.topics-toolbar button:has-text("Select All")').click();
    await expect(boxes.first()).toBeChecked();
    await page.locator(`.chip--button:has-text("${count}")`).first().click();
    await page.locator('.start-interview-btn').click();
    await page.waitForURL(/\/interview\/session\/[^/?#]+/);
    for (let i = 1; i <= count; i++) {
      await page.locator('.io-option').first().click();
      if (i < count) {
        await page.locator('.pg-next').first().click();
        await expect(page.locator('.interview-progress')).toContainText(`Question ${i + 1}`);
      }
    }
    await page.locator('.show-results-btn').click();
    await expectSubmitDialogOpen(page);
  }

  test('on open, focus lands on the labelled dialog container (autoFocus: \'dialog\', consistent with this app\'s other dialogs), not left on the trigger', async ({ page }) => {
    await reachSubmitDialog(page);

    // The redesigned dialog (a plain modal div, no longer MatDialog) moves focus to its own heading once it is exposed: poll rather
    // than check once, as focus is applied in the render hook after the dialog is shown.
    await expect.poll(() =>
      page.evaluate(() => document.activeElement?.id)
    ).toBe('submit-dialog-title');

    const focused = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      const dialog = el?.closest('[role="dialog"]') as HTMLElement | null;
      const labelledbyId = dialog?.getAttribute('aria-labelledby') || '';
      const labelText = labelledbyId ? (document.getElementById(labelledbyId)?.textContent || '').trim() : '';
      return { tag: el?.tagName, role: dialog?.getAttribute('role'), modal: dialog?.getAttribute('aria-modal'), labelledby: labelledbyId, labelText };
    });
    expect(focused.tag).toBe('H2');
    expect(focused.role).toBe('dialog');
    expect(focused.modal).toBe('true');
    expect(focused.labelledby).toBe('submit-dialog-title');
    expect(focused.labelText).toContain('Submit Assessment?');
  });

  test('Cancel ("Continue Assessment") restores focus to the Show Results trigger button, not <body>; session is unchanged', async ({ page }) => {
    await reachSubmitDialog(page);

    await page.locator('button:has-text("Continue Assessment")').click();
    await expectSubmitDialogClosed(page);

    const after = await page.evaluate(() => ({
      tag: document.activeElement?.tagName,
      cls: (document.activeElement as HTMLElement)?.className || '',
    }));
    expect(after.tag).not.toBe('BODY');
    expect(after.cls).toContain('show-results-btn');

    // Cancelling must not have submitted — still on the session route.
    await expect(page).toHaveURL(/\/interview\/session\//);
  });

  test('Cancel via keyboard (Tab to it, Enter) restores focus the same way', async ({ page }) => {
    await reachSubmitDialog(page);
    await expectSubmitDialogActionsReady(page);

    // Don't assume which button MatDialog's autofocus lands on first — Tab
    // within the dialog's own focus trap until "Continue Assessment" itself
    // has focus, bounded so a genuine regression (trap escaping the dialog,
    // or the button never reachable) still fails instead of looping forever.
    await tabUntil(
      page,
      async () => page.evaluate(() => (document.activeElement?.textContent || '').trim() === 'Continue Assessment'),
      5
    );
    await page.keyboard.press('Enter');
    await expectSubmitDialogClosed(page);

    const after = await page.evaluate(() => (document.activeElement as HTMLElement)?.className || '');
    expect(after).toContain('show-results-btn');
  });
});

test.describe('Interview Review focus management (fix regression)', () => {
  /**
   * Builder -> a Custom Interview -> answered -> submitted -> Results.
   * Mouse-driven setup; not what these tests are about. 10 is the smallest
   * of the Builder's actual question-count chips ([10, 20, 30] — see
   * build-your-interview.component.ts's countOptions), not an arbitrary
   * guess.
   */
  async function reachResults(page: Page, count = 10): Promise<void> {
    await page.goto('/interview');
    await page.locator('.chip:has-text("Beginner")').first().click();
    const boxes = page.locator('.topic-check input[type="checkbox"]');
    await expect(boxes.first()).toBeVisible();
    await page.locator('.topics-toolbar button:has-text("Select All")').click();
    await expect(boxes.first()).toBeChecked();
    await page.locator(`.chip--button:has-text("${count}")`).first().click();
    await page.locator('.start-interview-btn').click();
    await page.waitForURL(/\/interview\/session\/[^/?#]+/);
    for (let i = 1; i <= count; i++) {
      await page.locator('.io-option').first().click();
      if (i < count) {
        await page.locator('.pg-next').first().click();
        await expect(page.locator('.interview-progress')).toContainText(`Question ${i + 1}`);
      }
    }
    await page.locator('.show-results-btn').click();
    await expectSubmitDialogOpen(page);
    await expectSubmitDialogActionsReady(page);
    await submitDialog(page).getByRole('button', { name: 'Submit Assessment' }).click();
    await page.waitForURL(/\/interview\/results\/[^/?#]+/);
  }

  async function openReviewViaKeyboard(page: Page): Promise<void> {
    await tabUntil(page, async () => page.evaluate(() => (document.activeElement?.textContent || '').trim() === 'Review Answers'));
    await pressKey(page, 'Enter');
  }

  test('keyboard-open: focus lands on the Review heading (tabindex=-1, visible outline), and Tab continues logically into the filter toolbar', async ({ page }) => {
    await reachResults(page);
    await openReviewViaKeyboard(page);

    await expect(page.locator('#interview-review-heading')).toBeFocused();
    const heading = await page.evaluate(() => ({
      tag: document.activeElement?.tagName,
      tabindex: document.activeElement?.getAttribute('tabindex'),
      outline: getComputedStyle(document.activeElement as Element).outlineStyle,
    }));
    expect(heading.tag).toBe('H2');
    expect(heading.tabindex).toBe('-1'); // programmatic target, no extra ordinary Tab stop
    expect(heading.outline).not.toBe('none');

    // Logical path: Tab from the heading reaches the filter toolbar next —
    // Angular Aria's ngToolbar (roving tabindex) is untouched by this fix.
    await tabUntil(page, async () => page.evaluate(() => (document.activeElement as HTMLElement)?.classList?.contains('rv-filter')), 10);
    const label = await page.evaluate(() => document.activeElement?.getAttribute('aria-label') || '');
    expect(label.startsWith('All')).toBe(true);
    await pressKey(page, 'ArrowRight');
    await pressKey(page, 'Enter');
    await expect.poll(() => page.evaluate(() => document.activeElement?.getAttribute('aria-checked'))).toBe('true');
  });

  test('keyboard-close: focus returns to the rendered trigger button (not a destroyed element, not <body>), result unchanged', async ({ page }) => {
    await reachResults(page);
    const scoreBefore = (await page.locator('.score-pct').innerText()).trim();

    await openReviewViaKeyboard(page);
    await expect(page.locator('#interview-review-heading')).toBeFocused();

    await tabUntil(page, async () => page.evaluate(() => (document.activeElement?.textContent || '').trim() === 'Hide Review'));
    await pressKey(page, 'Enter');
    await expect(page.locator('aqp-interview-review')).toBeHidden();

    const after = await page.evaluate(() => ({
      tag: document.activeElement?.tagName,
      text: (document.activeElement?.textContent || '').trim(),
    }));
    expect(after.tag).toBe('BUTTON');
    expect(after.tag).not.toBe('BODY');
    expect(after.text).toBe('Review Answers'); // relabeled back, same element

    expect((await page.locator('.score-pct').innerText()).trim()).toBe(scoreBefore);
  });

  test('repeated open/close cycles: the SAME button element persists (never recreated), focus lands correctly every time', async ({ page }) => {
    await reachResults(page);
    await tabUntil(page, async () => page.evaluate(() => (document.activeElement?.textContent || '').trim() === 'Review Answers'));
    // Mark the actual DOM node so a later read proves identity, not just text.
    await page.evaluate(() => (document.activeElement as HTMLElement)?.setAttribute('data-test-identity', 'review-toggle'));

    for (let cycle = 1; cycle <= 3; cycle++) {
      await pressKey(page, 'Enter'); // open
      await expect(page.locator('#interview-review-heading')).toBeFocused();

      await tabUntil(page, async () => page.evaluate(() => (document.activeElement?.textContent || '').trim() === 'Hide Review'));
      const identity = await page.evaluate(() => document.activeElement?.getAttribute('data-test-identity'));
      expect(identity, `cycle ${cycle}: toggle button identity lost — it was recreated`).toBe('review-toggle');

      await pressKey(page, 'Enter'); // close
      await expect(page.locator('aqp-interview-review')).toBeHidden();
      const afterClose = await page.evaluate(() => ({
        tag: document.activeElement?.tagName,
        identity: document.activeElement?.getAttribute('data-test-identity'),
      }));
      expect(afterClose.tag, `cycle ${cycle}`).toBe('BUTTON');
      expect(afterClose.identity, `cycle ${cycle}`).toBe('review-toggle');
    }
  });

  test('no console/page errors across open -> close -> navigate-away (component destruction)', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });

    await reachResults(page);
    await openReviewViaKeyboard(page);
    await expect(page.locator('#interview-review-heading')).toBeFocused();
    await tabUntil(page, async () => page.evaluate(() => (document.activeElement?.textContent || '').trim() === 'Hide Review'));
    await pressKey(page, 'Enter');
    await expect(page.locator('aqp-interview-review')).toBeHidden();

    // Navigate away while the component (and its focus-management effect)
    // is still live — destruction must not throw or leave a pending
    // afterNextRender callback misfiring on a torn-down view.
    await page.locator('a:has-text("Export Report")').first().click();
    await page.waitForURL(/\/interview\/report\/[^/?#]+/);

    expect(errors).toEqual([]);
  });

  test('mouse/touch: clicking "Review Answers" still opens it, and the same button still closes it', async ({ page }) => {
    await reachResults(page);
    await page.getByRole('button', { name: 'Review Answers' }).click();
    await expect(page.locator('aqp-interview-review')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Hide Review' })).toBeVisible();

    await page.getByRole('button', { name: 'Hide Review' }).click();
    await expect(page.locator('aqp-interview-review')).toBeHidden();
    await expect(page.getByRole('button', { name: 'Review Answers' })).toBeVisible();
  });

  const focusVisibilityVariants: Array<{ label: string; apply: (page: Page) => Promise<void> }> = [
    { label: 'light theme, desktop', apply: async () => {} },
    { label: 'dark theme, desktop', apply: async (page) => page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark')) },
    { label: '375px width, light theme', apply: async (page) => page.setViewportSize({ width: 375, height: 667 }) },
  ];
  for (const variant of focusVisibilityVariants) {
    test(`${variant.label}: Review heading focus outline is visible, not clipped, no new horizontal overflow`, async ({ page }) => {
      await variant.apply(page);
      await reachResults(page);
      await openReviewViaKeyboard(page);
      await expect(page.locator('#interview-review-heading')).toBeFocused();
      // toBeFocused() resolves the instant the focus event fires, which can
      // be a tick ahead of Angular's own render/scroll settling (observed:
      // an interim layout read a transient, incorrect clip.left before
      // settling to its real position a few hundred ms later) — let it
      // settle before reading geometry, same established pattern as this
      // file's other post-action waits (e.g. selectOptionsViaKeyboard).
      await page.waitForTimeout(300);

      const outline = await page.evaluate(() => getComputedStyle(document.activeElement as Element).outlineStyle);
      expect(outline).not.toBe('none');

      const clip = await page.evaluate(() => {
        const r = (document.activeElement as Element).getBoundingClientRect();
        return { left: r.left, right: r.right, viewportWidth: window.innerWidth };
      });
      expect(clip.left).toBeGreaterThanOrEqual(0);
      expect(clip.right).toBeLessThanOrEqual(clip.viewportWidth + 2);

      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(2);
    });
  }
});
