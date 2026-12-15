import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ScoreVisualComponent } from './score-visual.component';

/**
 * The Correct / Incorrect / Timed Out breakdown is ONE Narrator group: the
 * visible rows are hidden from AT and the group exposes a single text node,
 * built from the same signals that render the visible rows. (It was a
 * role="img", which Narrator spoke as "graphic".)
 */
// The rows now draw a decorative Material icon (replacing the old ✔ ✖ ⏱ ○ symbols); these tests compare "symbol + text" so they still pin the visible text.
const ICON_SYMBOL: Record<string, string> = {
  check_circle_outline: '✔',
  highlight_off: '✖',
  schedule: '⏱',
  radio_button_unchecked: '○'
};
const rowText = (r: Element): string =>
  ICON_SYMBOL[(r.querySelector('.bd-icon')?.textContent ?? '').trim()] + ' ' + (r.querySelector('.bd-text')?.textContent ?? '').trim();

describe('ScoreVisualComponent — score breakdown group', () => {
  let fixture: ComponentFixture<ScoreVisualComponent>;
  let root: HTMLElement;

  const setCounts = (
    correct: number,
    incorrect: number,
    timedOut: number
  ): void => {
    fixture.componentRef.setInput('correctCount', correct);
    fixture.componentRef.setInput('incorrectCount', incorrect);
    fixture.componentRef.setInput('timedOutCount', timedOut);
    fixture.detectChanges();
    TestBed.tick();
  };
  const group = (): HTMLElement => root.querySelector('.score-breakdown')!;
  const exposed = (): HTMLElement =>
    group().querySelector('.intro-exposed-text')!;
  const visibleRows = (): string[] =>
    Array.from(group().querySelectorAll('.breakdown-item')).map(rowText);

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [ScoreVisualComponent] });
    fixture = TestBed.createComponent(ScoreVisualComponent);
    root = fixture.nativeElement as HTMLElement;
    setCounts(7, 0, 0);
  });

  it('is a role="group", not a graphic', () => {
    expect(group().getAttribute('role')).toBe('group');
    expect(group().hasAttribute('aria-label')).toBe(false);
  });

  it('keeps the existing keyboard behaviour: no new Tab stop, nothing focusable inside', () => {
    expect(group().hasAttribute('tabindex')).toBe(false);
    expect(
      group().querySelectorAll('[tabindex], a, button, input')
    ).toHaveLength(0);
  });

  it('hides the visible rows from assistive technology and keeps their symbols and colours', () => {
    const visible = group().querySelector('[data-intro-visible]')!;
    expect(visible.getAttribute('aria-hidden')).toBe('true');
    expect(visibleRows()).toEqual([
      '✔ 7 Correct',
      '✖ 0 Incorrect',
      '⏱ 0 Timed Out',
      '○ 0 Unanswered'
    ]);
    for (const cls of ['correct', 'incorrect', 'timed-out', 'unanswered']) {
      expect(visible.querySelector('.breakdown-item.' + cls)).not.toBeNull();
    }
  });

  it('draws the four decorative Material icons (TODO #24): hidden from AT, not focusable, in the hidden visible copy only', () => {
    const icons = Array.from(group().querySelectorAll('.breakdown-item .bd-icon'));
    expect(icons.map((i) => (i.textContent ?? '').trim())).toEqual(['check_circle_outline', 'highlight_off', 'schedule', 'radio_button_unchecked']);
    for (const i of icons) {
      expect(i.getAttribute('aria-hidden')).toBe('true');
      expect(i.closest('[data-intro-visible]')).not.toBeNull();
    }
    expect(exposed().textContent).not.toMatch(/check_circle|highlight_off|schedule|radio_button/);
  });

  it('exposes exactly ONE text node, one line per row, outside the hidden wrapper', () => {
    expect(exposed().childNodes).toHaveLength(1);
    expect(exposed().firstChild?.nodeType).toBe(Node.TEXT_NODE);
    expect(exposed().textContent).toBe(
      '7 Correct\n0 Incorrect\n0 Timed Out\n0 Unanswered'
    );
    expect(exposed().closest('[aria-hidden="true"]')).toBeNull();
  });

  it('uses the same signals for the visible rows and the exposed text', () => {
    const c = fixture.componentInstance;
    expect(exposed().textContent).toBe(c.breakdownExposedText());
    expect(c.breakdownExposedText()).toBe(
      [
        c.correctText(),
        c.incorrectText(),
        c.timedOutText(),
        c.unansweredText()
      ].join('\n')
    );
    // Every visible row is its signal text plus the symbol, and nothing else.
    expect(visibleRows().map((r) => r.slice(2))).toEqual(
      c.breakdownExposedText().split('\n')
    );
  });

  it('follows the real counts', () => {
    setCounts(3, 4, 2);
    expect(visibleRows()).toEqual([
      '✔ 3 Correct',
      '✖ 4 Incorrect',
      '⏱ 2 Timed Out',
      '○ 0 Unanswered'
    ]);
    expect(exposed().textContent).toBe(
      '3 Correct\n4 Incorrect\n2 Timed Out\n0 Unanswered'
    );
    expect(exposed().childNodes).toHaveLength(1);
  });

  it('leaves the other score visuals as they were (the ring and badge are groups; the stars are a neutral wrapper with one text node)', () => {
    expect(root.querySelector('.circular-score')?.getAttribute('role')).toBe(
      'group'
    ); // see score-visual-ring.spec.ts
    expect(root.querySelector('.star-icons')?.hasAttribute('role')).toBe(false); // a neutral wrapper, see score-visual-stars.spec.ts
    expect(root.querySelector('.achievement-badge')?.getAttribute('role')).toBe(
      'group'
    ); // now a group (see score-visual-badge.spec.ts)
  });
});

describe('ScoreVisualComponent — Unanswered row', () => {
  let fixture: ComponentFixture<ScoreVisualComponent>;
  let root: HTMLElement;
  const rows = (): string[] =>
    Array.from(root.querySelectorAll('.score-breakdown .breakdown-item')).map(rowText);
  const exposed = (): string =>
    root.querySelector('.score-breakdown .intro-exposed-text')!.textContent ??
    '';

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [ScoreVisualComponent] });
    fixture = TestBed.createComponent(ScoreVisualComponent);
    root = fixture.nativeElement as HTMLElement;
  });

  it('always shows Unanswered, as "0 Unanswered" when every question was attempted', () => {
    fixture.componentRef.setInput('correctCount', 5);
    fixture.componentRef.setInput('incorrectCount', 2);
    fixture.detectChanges();
    TestBed.tick();
    expect(rows()).toEqual([
      '✔ 5 Correct',
      '✖ 2 Incorrect',
      '⏱ 0 Timed Out',
      '○ 0 Unanswered'
    ]);
    expect(exposed()).toBe('5 Correct\n2 Incorrect\n0 Timed Out\n0 Unanswered');
  });

  it('shows "0 Unanswered" when every question is answered correctly (every zero is shown)', () => {
    fixture.componentRef.setInput('correctCount', 10);
    fixture.componentRef.setInput('incorrectCount', 0);
    fixture.componentRef.setInput('timedOutCount', 0);
    fixture.componentRef.setInput('unansweredCount', 0);
    fixture.detectChanges();
    TestBed.tick();
    expect(rows()).toEqual([
      '✔ 10 Correct',
      '✖ 0 Incorrect',
      '⏱ 0 Timed Out',
      '○ 0 Unanswered'
    ]);
    expect(exposed()).toBe(
      '10 Correct\n0 Incorrect\n0 Timed Out\n0 Unanswered'
    );
    // hidden from AT like the other rows: only the one exposed item is announced
    expect(
      root
        .querySelector('.breakdown-item.unanswered')!
        .closest('[aria-hidden="true"]')
    ).not.toBeNull();
    expect(
      root.querySelectorAll('.score-breakdown .intro-exposed-text')
    ).toHaveLength(1);
  });

  it('shows skipped questions as Unanswered, in the visible rows and the single exposed text', () => {
    fixture.componentRef.setInput('correctCount', 1);
    fixture.componentRef.setInput('incorrectCount', 0);
    fixture.componentRef.setInput('unansweredCount', 6);
    fixture.detectChanges();
    TestBed.tick();
    expect(rows()).toEqual([
      '✔ 1 Correct',
      '✖ 0 Incorrect',
      '⏱ 0 Timed Out',
      '○ 6 Unanswered'
    ]);
    expect(exposed()).toBe('1 Correct\n0 Incorrect\n0 Timed Out\n6 Unanswered');
  });
});
