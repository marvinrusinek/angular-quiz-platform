import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter, Router } from '@angular/router';

import { InterviewResultsComponent } from './interview-results.component';
import type { InterviewResultViewModel } from '@shared/models/interview/interview-view-models';
import { BackendInterviewResultService } from '@features/interview/services/backend-interview-result.service';
import { BackendInterviewSessionService } from '@features/interview/services/backend-interview-session.service';
import { AssessmentIntegrityService } from '@features/interview/services/assessment-integrity.service';

/**
 * Interview Results — navigation off this single attempt.
 *
 * "View Your Progress" sits beside the existing "View Interview History" and,
 * like it, is a plain link: neither ends the session or drops the result.
 * Leaving through "Build Another" / "Return to Quiz Selection" still does.
 */
const RESULT: InterviewResultViewModel = {
  sessionId: 'is_test',
  submittedAtMs: Date.UTC(2026, 8, 1, 10),
  submittedByExpiry: false,
  total: 10,
  answered: 10,
  unanswered: 0,
  correct: 7,
  incorrect: 3,
  percentage: 70,
  durationSeconds: 900,
  timeUsedSeconds: 540,
  config: {
    mode: 'custom',
    difficulty: 'beginner',
    topicIds: ['router'],
    questionCount: 10
  },
  byTopic: [
    {
      topicId: 'router',
      title: 'Angular Router',
      correct: 7,
      incorrect: 3,
      unanswered: 0,
      total: 10,
      percentage: 70
    }
  ],
  review: []
};

describe('InterviewResultsComponent — navigation actions', () => {
  let fixture: ComponentFixture<InterviewResultsComponent>;
  let el: HTMLElement;
  const clearResult = jest.fn();
  const clearSession = jest.fn();

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    clearResult.mockClear();
    clearSession.mockClear();

    TestBed.configureTestingModule({
      imports: [InterviewResultsComponent],
      providers: [
        provideRouter([]),
        provideNoopAnimations(),
        {
          provide: BackendInterviewResultService,
          useValue: {
            result: signal(RESULT),
            error: signal(null),
            loading: signal(false),
            clear: clearResult,
            reload: jest.fn()
          }
        },
        { provide: BackendInterviewSessionService, useValue: { clearSession } }
      ]
    });
    fixture = TestBed.createComponent(InterviewResultsComponent);
    el = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  });

  afterEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  const gateway = (): HTMLAnchorElement[] =>
    Array.from(
      el.querySelectorAll<HTMLAnchorElement>(
        '.interview-results__history-link a'
      )
    );
  const text = (n: Element | null | undefined): string =>
    (n?.textContent ?? '').replace(/\s+/g, ' ').trim();

  it('offers "View Your Progress" beside "View Interview History", routed to /progress', () => {
    expect(gateway().map(text)).toEqual([
      'View Interview History',
      'View Your Progress'
    ]);
    expect(gateway().map((a) => a.getAttribute('href'))).toEqual([
      '/interview/history',
      '/progress'
    ]);
  });

  it('the Interview History link still routes where it did', () => {
    expect(gateway()[0].getAttribute('href')).toBe('/interview/history');
  });

  // â”€â”€ Export Report â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  const exportLink = (): HTMLAnchorElement | undefined =>
    Array.from(
      el.querySelectorAll<HTMLAnchorElement>('.interview-results__actions a')
    ).find((a) => text(a) === 'Export Report');

  it('offers "Export Report" for a finalized result, as a real link to that attempt report', () => {
    const link = exportLink()!;
    expect(link).toBeDefined();
    expect(link.tagName).toBe('A');
    expect(link.getAttribute('href')).toBe('/interview/report/is_test');
  });

  it('labels the Results action "Export Report" — the print wording belongs to the report page', () => {
    const actions = Array.from(
      el.querySelectorAll(
        '.interview-results__actions a, .interview-results__actions button'
      )
    ).map(text);
    expect(actions).toContain('Export Report');
    expect(actions.some((t) => /print|pdf/i.test(t))).toBe(false);
  });

  it('exporting is plain navigation: it does not end the session or drop the result', () => {
    const navigate = jest
      .spyOn(TestBed.inject(Router), 'navigateByUrl')
      .mockResolvedValue(true);
    exportLink()!.click();
    expect(clearSession).not.toHaveBeenCalled();
    expect(clearResult).not.toHaveBeenCalled();
    navigate.mockRestore();
  });

  it('leaves the existing Results actions untouched', () => {
    const actions = Array.from(
      el.querySelectorAll(
        '.interview-results__actions a, .interview-results__actions button'
      )
    ).map(text);
    expect(actions).toEqual([
      'Review Answers',
      'Export Report',
      'Build Another Assessment',
      'Return to Quiz Selection'
    ]);
  });

  it('navigates to /progress WITHOUT ending the session or dropping the result — like the history link', () => {
    const navigateByUrl = jest
      .spyOn(TestBed.inject(Router), 'navigateByUrl')
      .mockResolvedValue(true);

    gateway()[1].click();

    expect(navigateByUrl).toHaveBeenCalledTimes(1);
    expect(navigateByUrl.mock.calls[0][0].toString()).toBe('/progress');
    expect(clearResult).not.toHaveBeenCalled();
    expect(clearSession).not.toHaveBeenCalled();
  });

  it('leaving through "Return to Quiz Selection" STILL ends the session (unchanged)', () => {
    const navigate = jest
      .spyOn(TestBed.inject(Router), 'navigate')
      .mockResolvedValue(true);

    fixture.componentInstance.returnToSelection();

    expect(clearResult).toHaveBeenCalledTimes(1);
    expect(clearSession).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledWith(['/quiz']);
  });

  it('leaving through "Build Another Assessment" STILL ends the session (unchanged)', () => {
    const navigate = jest
      .spyOn(TestBed.inject(Router), 'navigate')
      .mockResolvedValue(true);

    fixture.componentInstance.buildAnother();

    expect(clearResult).toHaveBeenCalledTimes(1);
    expect(clearSession).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledWith(['/interview']);
  });

  it('does not alter the result shown: score, counts and kind label are as before', () => {
    expect(text(el.querySelector('.score-pct'))).toBe('70%');
    expect(text(el.querySelector('.score-sub'))).toContain('7 / 10');
    expect(text(el.querySelector('.interview-results__kind'))).toBe(
      'Custom Interview'
    );
  });
});

/**
 * CONFIRMED (2026-10-17, traced via real focus events): arriving here from
 * the session's "Submit Assessment" flow leaves focus on `document.body` —
 * the submit button that held it is destroyed on navigation, and nothing on
 * this page claimed focus. Narrator then finishes whatever it had queued on
 * the session screen instead of announcing this page. This asserts the fix:
 * "Assessment Complete" receives real DOM focus once, the first time a
 * result renders.
 */
describe('InterviewResultsComponent — entry focus', () => {
  let fixture: ComponentFixture<InterviewResultsComponent>;
  let el: HTMLElement;

  function render(result: InterviewResultViewModel | null): void {
    TestBed.configureTestingModule({
      imports: [InterviewResultsComponent],
      providers: [
        provideRouter([]),
        provideNoopAnimations(),
        {
          provide: BackendInterviewResultService,
          useValue: {
            result: signal(result),
            error: signal(null),
            loading: signal(false),
            clear: jest.fn(),
            reload: jest.fn()
          }
        },
        {
          provide: BackendInterviewSessionService,
          useValue: { clearSession: jest.fn() }
        }
      ]
    });
    fixture = TestBed.createComponent(InterviewResultsComponent);
    el = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  }

  afterEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('opens at the TOP (arriving from the long session page), and keeps the heading focus', async () => {
    const scrollTo = jest
      .spyOn(window, 'scrollTo')
      .mockImplementation(() => undefined);
    render(RESULT);
    await fixture.whenStable();
    fixture.detectChanges();
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, left: 0 });
    expect(document.activeElement).toBe(
      el.querySelector('.interview-results__title')
    );
    scrollTo.mockRestore();
  });

  it('moves focus to "Assessment Complete" once a real result renders', async () => {
    render(RESULT);
    await fixture.whenStable();
    fixture.detectChanges();

    const heading = el.querySelector('.interview-results__title');
    expect(document.activeElement).toBe(heading);
    expect(heading!.getAttribute('tabindex')).toBe('-1');
  });

  it('does not focus anything when there is no result yet (guard-fallback error branch)', async () => {
    render(null);
    await fixture.whenStable();
    fixture.detectChanges();

    expect(document.activeElement).not.toBe(
      el.querySelector('.interview-results__title')
    );
  });
});

/**
 * CONFIRMED (manual Narrator Scan Mode report, 2026-10-18): the score hero
 * and each stat-grid entry were read as separate lines (label, then value,
 * as two stops) instead of one coherent phrase. Fix: one combined phrase,
 * as real text; the existing visible pieces (dt/dd, score-pct/score-sub)
 * get `aria-hidden="true"` so they aren't ALSO read — one source, no
 * duplicate speech, values are the real dynamic result (not hardcoded),
 * and the visible layout/text is unchanged (aria-hidden never affects
 * rendering).
 *
 * SECOND CONFIRMED DEFECT: `role="group"` was first placed on the hidden
 * span itself — Narrator's highlight then landed to the right of the
 * visible card (the span's own clipped 1x1px box, not the card's).
 *
 * THIRD CONFIRMED DEFECT: moving `role="group"` to the real wrapper and
 * the hidden span off-screen fixed the shift but made the highlight
 * ABSENT — Narrator's actual reading target turned out to be the
 * text-bearing span itself, not necessarily its `role="group"`
 * ancestor, so an off-screen span produced an off-screen highlight. Fix:
 * the span now OVERLAYS its parent exactly (`inset:0` + `opacity:0` on a
 * `position:relative` parent, see the .scss file's own comment) —
 * confirmed via CDP that its own bounding box now matches the visible
 * card, so the highlight lands correctly regardless of which of the two
 * nodes Narrator targets.
 */
describe('InterviewResultsComponent — statistics read as one coherent group each', () => {
  let fixture: ComponentFixture<InterviewResultsComponent>;
  let el: HTMLElement;

  function render(result: InterviewResultViewModel): void {
    TestBed.configureTestingModule({
      imports: [InterviewResultsComponent],
      providers: [
        provideRouter([]),
        provideNoopAnimations(),
        {
          provide: BackendInterviewResultService,
          useValue: {
            result: signal(result),
            error: signal(null),
            loading: signal(false),
            clear: jest.fn(),
            reload: jest.fn()
          }
        },
        {
          provide: BackendInterviewSessionService,
          useValue: { clearSession: jest.fn() }
        }
      ]
    });
    fixture = TestBed.createComponent(InterviewResultsComponent);
    el = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  }

  const groupText = (selector: string): string | null =>
    (el.querySelector(`${selector} .intro-exposed-text`)?.textContent ?? null)
      ?.replace(/\s+/g, ' ')
      .trim() ?? null;

  it('exposes the score hero as one named object, using the actual values', () => {
    // role="img" (not "group" + hidden text — see scoreAccessibleSummary's
    // own comment): the name comes from aria-label so Narrator's highlight
    // tracks this real, already-correctly-sized element directly, with no
    // separate hidden leaf.
    render(RESULT); // percentage 70, correct 7, total 10
    const hero = el.querySelector('.score-hero')!;
    expect(hero.getAttribute('role')).toBe('img');
    expect(hero.getAttribute('aria-label')).toBe('70%, 7 out of 10 correct');
  });

  it('groups each stat-grid entry into one real-text phrase, using the actual values', () => {
    render(RESULT); // answered 10, unanswered 0, correct 7, incorrect 3, timeUsedSeconds 540, difficulty beginner
    const stats = el.querySelectorAll('.stat-grid > div');
    stats.forEach((div) => expect(div.getAttribute('role')).toBe('group'));
    const texts = Array.from(stats).map((div) =>
      div
        .querySelector('.intro-exposed-text')!
        .textContent!.replace(/\s+/g, ' ')
        .trim()
    );
    expect(texts).toEqual([
      'Answered, 10',
      'Unanswered, 0',
      'Correct, 7',
      'Incorrect, 3',
      'Time used, 9 minutes 0 seconds',
      'Difficulty, Beginner'
    ]);
  });

  it('the score hero has no hidden text leaf — its name is an attribute on the real card itself', () => {
    render(RESULT);
    const card = el.querySelector('.score-hero')!;
    expect(card.getAttribute('role')).toBe('img');
    expect(card.querySelector('.visually-hidden-overlay')).toBeNull();
  });

  it('hides the duplicate visible pieces from the accessibility tree so nothing is spoken twice', () => {
    render(RESULT);
    expect(el.querySelector('.score-pct')!.getAttribute('aria-hidden')).toBe(
      'true'
    );
    expect(el.querySelector('.score-sub')!.getAttribute('aria-hidden')).toBe(
      'true'
    );
    // the label and value of each stat sit in ONE hidden wrapper; one exposed text node says the phrase
    el.querySelectorAll('.stat-grid > div').forEach((div) => {
      expect(
        div.querySelector('.stat__visible')!.getAttribute('aria-hidden')
      ).toBe('true');
      expect(div.querySelectorAll('.intro-exposed-text')).toHaveLength(1);
      expect(
        div
          .querySelector('.intro-exposed-text')!
          .closest('[aria-hidden="true"]')
      ).toBeNull();
    });
    expect(el.querySelector('.stat-grid')!.getAttribute('role')).toBe('none');
  });

  it('does not change the VISIBLE text or layout — aria-hidden only affects the accessibility tree', () => {
    render(RESULT);
    expect(el.querySelector('.score-pct')!.textContent!.trim()).toBe('70%');
    expect(el.querySelector('.score-sub')!.textContent).toContain('7 / 10');
    expect(el.querySelector('.stat-grid dd')!.textContent!.trim()).toBe('10'); // Answered
  });

  it('the new groups and hidden spans carry no tabindex and are not live regions — static content only', () => {
    render(RESULT);
    el.querySelectorAll(
      '[role="group"], [role="img"], .intro-exposed-text'
    ).forEach((node) => {
      expect(node.getAttribute('tabindex')).toBeNull();
      expect(node.getAttribute('aria-live')).toBeNull();
    });
  });

  it('is absent for a role preset, which has no single difficulty (unchanged behavior)', () => {
    render({
      ...RESULT,
      config: {
        ...RESULT.config,
        mode: 'preset',
        difficulty: undefined as never
      }
    });
    const stats = el.querySelectorAll('.stat-grid > div');
    expect(stats.length).toBe(5); // no Difficulty entry at all, same as before
  });

  /**
   * CONFIRMED (manual Narrator retest, 2026-10-19). "View Topic Trends"
   * used to sit directly before the Interview Readiness heading, with
   * nothing else between them, which caused that heading to fragment
   * under sequential Down Arrow reading. Moved the real link to AFTER the
   * complete Readiness section — normal document flow, no CSS reordering
   * — so it no longer precedes that heading in DOM/AX order at all. These
   * assertions confirm the structural facts a browser can verify; actual
   * Narrator speech was confirmed separately via manual retest.
   */
  describe('"View Topic Trends" link — after the Readiness and Certificate sections', () => {
    it('is a single real, keyboard-operable link to the per-topic breakdown — no duplicate text anywhere', () => {
      render(RESULT);
      // Count only leaf text matches (elements with no element children of
      // their own) so a wrapping <p> around the <a> isn't double-counted
      // as a second occurrence of the same text.
      const matches = Array.from(el.querySelectorAll('*')).filter(
        (node) =>
          node.children.length === 0 &&
          node.textContent?.trim() === 'View Topic Trends'
      );
      expect(matches.length).toBe(1);
      const link = el.querySelector(
        '.interview-results__topic-trends-link a'
      ) as HTMLAnchorElement;
      expect(link).not.toBeNull();
      expect(link).toBe(matches[0]); // the text is directly inside the <a>: one node, like "Export Report"
      expect(link.children).toHaveLength(0);
      expect(link.getAttribute('tabindex')).not.toBe('-1');
    });

    it('comes after the complete Readiness AND Certificate sections (never directly before a heading), before the history links', () => {
      render(RESULT);
      const readiness = el.querySelector('.interview-results__readiness')!;
      const certificate = el.querySelector('.interview-results__certificate')!;
      const linkWrapper = el.querySelector(
        '.interview-results__topic-trends-link'
      )!;
      const history = el.querySelector('.interview-results__history-link')!;
      const follows = (a: Element, b: Element): boolean =>
        !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
      expect(follows(readiness, linkWrapper)).toBe(true);
      expect(follows(certificate, linkWrapper)).toBe(true);
      expect(follows(linkWrapper, history)).toBe(true);
    });
  });
});

/**
 * CONFIRMED (manual Narrator report, 2026-10-18): "Focus changes:" and its
 * value were read as two separate stops; the user also reported pressing
 * Tab announced "0". Verified via a full real-page Tab-cycle trace that
 * this paragraph has no tabindex and is never a Tab stop — not an
 * unintended focusable element, so only the reading-grouping fix applies
 * here (same technique as the stat-grid, reusing this paragraph's own
 * real, already-correctly-sized box rather than adding a new element).
 */
describe('InterviewResultsComponent — "Focus changes" reads as one phrase, not a Tab stop', () => {
  let fixture: ComponentFixture<InterviewResultsComponent>;
  let el: HTMLElement;

  function render(focusLossCount: number): void {
    TestBed.configureTestingModule({
      imports: [InterviewResultsComponent],
      providers: [
        provideRouter([]),
        provideNoopAnimations(),
        {
          provide: BackendInterviewResultService,
          useValue: {
            result: signal(RESULT),
            error: signal(null),
            loading: signal(false),
            clear: jest.fn(),
            reload: jest.fn()
          }
        },
        {
          provide: BackendInterviewSessionService,
          useValue: { clearSession: jest.fn() }
        },
        {
          provide: AssessmentIntegrityService,
          useValue: { focusLossCount: signal(focusLossCount) }
        }
      ]
    });
    fixture = TestBed.createComponent(InterviewResultsComponent);
    el = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  }

  it('is not a Tab stop (no tabindex) — the reported "0" announcement on Tab is not this element', () => {
    render(3);
    const p = el.querySelector('.interview-results__focus')!;
    expect(p.getAttribute('tabindex')).toBeNull();
    expect((p as HTMLElement).tabIndex).toBeLessThan(0);
  });

  it('exposes one combined "Focus changes, {count}" phrase, using the real dynamic count', () => {
    render(3);
    const p = el.querySelector('.interview-results__focus')!;
    expect(p.getAttribute('role')).toBe('group');
    const hidden = p.querySelector('.intro-exposed-text')!;
    expect(hidden.textContent!.replace(/\s+/g, ' ').trim()).toBe(
      'Focus changes, 3'
    );
    expect(hidden.getAttribute('role')).toBeNull();
  });

  it('hides the always-visible text from the accessibility tree so nothing is spoken twice', () => {
    render(0);
    const p = el.querySelector('.interview-results__focus')!;
    const visible = p.querySelector('span[aria-hidden="true"]')!;
    expect(visible.getAttribute('aria-hidden')).toBe('true');
  });

  it('does not change the visible text ("Focus changes: 0") or layout', () => {
    render(0);
    const visible = el.querySelector(
      '.interview-results__focus span[aria-hidden="true"]'
    )!;
    expect(visible.textContent!.replace(/\s+/g, ' ').trim()).toBe(
      'Focus changes: 0'
    );
  });

  it('carries no aria-live — static content only', () => {
    render(0);
    const p = el.querySelector('.interview-results__focus')!;
    expect(p.getAttribute('aria-live')).toBeNull();
  });
});

/**
 * REGRESSION (TODO #9): "Review Answers" opened mid-screen on a phone. Its heading was focused with a plain focus(), which scrolls an
 * element that is not yet visible to the CENTRE of the viewport, so the review started halfway down the screen with the page's buttons
 * still above it. Opening it now focuses the heading WITHOUT scrolling and then aligns it to the top of the viewport; closing it is
 * unchanged. (The real scroll position is checked in a browser; jsdom does not lay out or scroll.)
 */
describe('InterviewResultsComponent — opening Review Answers lands at the top', () => {
  let fixture: ComponentFixture<InterviewResultsComponent>;
  let el: HTMLElement;
  let focusSpy: jest.SpyInstance;
  let scrollSpy: jest.Mock;
  const originalScrollIntoView = Element.prototype.scrollIntoView;

  beforeEach(async () => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({
      imports: [InterviewResultsComponent],
      providers: [
        provideRouter([]),
        provideNoopAnimations(),
        {
          provide: BackendInterviewResultService,
          useValue: {
            result: signal(RESULT),
            error: signal(null),
            loading: signal(false),
            clear: jest.fn(),
            reload: jest.fn()
          }
        },
        { provide: BackendInterviewSessionService, useValue: { clearSession: jest.fn() } }
      ]
    });
    fixture = TestBed.createComponent(InterviewResultsComponent);
    el = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
    await fixture.whenStable();
    // spies are installed AFTER the page's own entry focus, so only the review's calls are counted
    scrollSpy = jest.fn();
    Element.prototype.scrollIntoView = scrollSpy as unknown as typeof Element.prototype.scrollIntoView;
    focusSpy = jest.spyOn(HTMLElement.prototype, 'focus');
  });

  afterEach(() => {
    focusSpy.mockRestore();
    Element.prototype.scrollIntoView = originalScrollIntoView;
    localStorage.clear();
    sessionStorage.clear();
  });

  const toggle = (): HTMLButtonElement =>
    el.querySelector('button.ir-btn[aria-expanded]') as HTMLButtonElement;
  const heading = (): HTMLElement | null =>
    el.querySelector('#interview-review-heading');

  const click = async (): Promise<void> => {
    toggle().click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  };

  it('opening focuses the heading WITHOUT scrolling, then aligns it to the top of the viewport (instantly)', async () => {
    await click();
    const h = heading();
    expect(h).not.toBeNull();
    const headingFocus = focusSpy.mock.calls
      .map((args, i) => ({ args, target: focusSpy.mock.contexts[i] }))
      .filter((call) => call.target === h);
    expect(headingFocus).toHaveLength(1);
    expect(headingFocus[0].args[0]).toEqual({ preventScroll: true });
    expect(scrollSpy).toHaveBeenCalledTimes(1);
    expect(scrollSpy.mock.contexts[0]).toBe(h);
    expect(scrollSpy).toHaveBeenCalledWith({ block: 'start', behavior: 'instant' });
    // focus first (the screen reader's cursor), then the scroll
    const focusOrder = focusSpy.mock.invocationCallOrder[
      focusSpy.mock.contexts.indexOf(h)
    ];
    expect(focusOrder).toBeLessThan(scrollSpy.mock.invocationCallOrder[0]);
    expect(document.activeElement === h || h!.getAttribute('tabindex') === '-1').toBe(true);
  });

  it('does nothing to focus or scroll when the page merely mounts', () => {
    expect(heading()).toBeNull();
    expect(scrollSpy).not.toHaveBeenCalled();
    expect(
      focusSpy.mock.contexts.filter((c: unknown) => c === el.querySelector('#interview-review-heading'))
    ).toHaveLength(0);
  });

  it('Hide Review is unchanged: focus returns to the toggle button, with no scroll call', async () => {
    await click(); // open
    scrollSpy.mockClear();
    focusSpy.mockClear();
    await click(); // close
    expect(heading()).toBeNull();
    expect(scrollSpy).not.toHaveBeenCalled();
    const toToggle = focusSpy.mock.contexts.indexOf(toggle());
    expect(toToggle).toBeGreaterThanOrEqual(0);
    // closing keeps the existing plain focus() on the button (no options)
    expect(focusSpy.mock.calls[toToggle]).toEqual([]);
  });

  it('opening and closing repeatedly lands at the top every time, once per open', async () => {
    for (let i = 1; i <= 3; i++) {
      await click(); // open
      expect(scrollSpy).toHaveBeenCalledTimes(i);
      expect(scrollSpy).toHaveBeenLastCalledWith({ block: 'start', behavior: 'instant' });
      await click(); // close
      expect(scrollSpy).toHaveBeenCalledTimes(i); // closing never scrolls
    }
    expect(heading()).toBeNull();
  });

  it('the review heading keeps a scroll margin so it sits just under the top edge (stylesheet)', () => {
    const sheet = readFileSync(
      join(__dirname, 'interview-results.component.scss'),
      'utf8'
    );
    const open = sheet.indexOf('&__review-heading {');
    expect(open).toBeGreaterThan(-1);
    const rule = sheet.slice(open, sheet.indexOf('&:focus-visible', open));
    expect(rule).toContain('scroll-margin-top: 12px;');
  });
});
