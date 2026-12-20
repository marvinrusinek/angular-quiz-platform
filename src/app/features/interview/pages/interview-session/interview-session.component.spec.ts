import { ApplicationRef } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { provideRouter, Router } from '@angular/router';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { of, Subject, throwError } from 'rxjs';

import { InterviewSessionComponent } from './interview-session.component';
import { BackendInterviewSessionService } from '@features/interview/services/backend-interview-session.service';
import { InterviewSessionReferenceStorage } from '@features/interview/services/interview-session-reference.storage';
import { InterviewApiService } from '@features/interview/services/api/interview-api.service';
import { InterviewApiError } from '@features/interview/services/api/interview-api.errors';
import { BackendInterviewTimerService } from '@features/interview/services/backend-interview-timer.service';
import { AssessmentIntegrityService } from '@features/interview/services/assessment-integrity.service';
import { BackendInterviewResultService } from '@features/interview/services/backend-interview-result.service';
import { InterviewHistoryService } from '@features/interview/services/interview-history.service';
import type {
  InterviewResultViewModel,
  InterviewSessionViewModel
} from '@shared/models/interview/interview-view-models';
import type { SaveInterviewAnswerResponse } from '@shared/models/api/interview-api.dto';

/**
 * The active session renders BACKEND-SAFE models only: no correctness, no
 * explanation, no local scoring. Multi-select comes from the server type.
 */
const TOKEN = 'a'.repeat(43);

const QUESTIONS = [
  {
    questionId: 'rxjs:q:0',
    sourceQuizId: 'rxjs',
    questionText: 'Which answer is correct?',
    type: 'single' as const,
    options: [
      { optionId: 101, text: 'A' },
      { optionId: 102, text: 'B' }
    ],
    flagged: false
  },
  {
    questionId: 'rxjs:q:1',
    sourceQuizId: 'rxjs',
    questionText: 'Select all that apply',
    type: 'multiple' as const,
    options: [
      { optionId: 201, text: 'C' },
      { optionId: 202, text: 'D' },
      { optionId: 203, text: 'E' }
    ],
    flagged: false
  },
  {
    questionId: 'signals:q:0',
    sourceQuizId: 'signals',
    questionText: 'True or false?',
    type: 'trueFalse' as const,
    options: [
      { optionId: 301, text: 'True' },
      { optionId: 302, text: 'False' }
    ],
    flagged: false
  }
];

function session(
  answers = new Map<string, readonly number[]>(),
  flags = new Map<string, boolean>()
): InterviewSessionViewModel {
  return {
    sessionId: 'is_1',
    status: 'active',
    createdAtMs: 1_700_000_000_000,
    expiresAtMs: 1_700_000_900_000,
    durationSeconds: 900,
    remainingSeconds: 900,
    config: {
      mode: 'custom',
      difficulty: 'mixed',
      topicIds: ['rxjs'],
      questionCount: 3
    },
    questions: QUESTIONS,
    answers,
    flags
  };
}

const saved = (
  questionId: string,
  ids: number[],
  answeredCount = 1
): SaveInterviewAnswerResponse => ({
  saved: true,
  questionId,
  selectedOptionIds: ids,
  answeredCount,
  questionCount: 3
});

let fixture: ComponentFixture<InterviewSessionComponent>;
let rendered = false;
let component: InterviewSessionComponent;
let backend: BackendInterviewSessionService;
let api: {
  saveAnswer: jest.Mock;
  submitSession: jest.Mock;
  resumeSession: jest.Mock;
  setReviewFlag: jest.Mock;
  getResult: jest.Mock;
};
let router: Router;

function render(
  answers?: Map<string, readonly number[]>,
  flags?: Map<string, boolean>
): void {
  backend = TestBed.inject(BackendInterviewSessionService);
  backend.activateCreatedSession(session(answers, flags), TOKEN);

  fixture = TestBed.createComponent(InterviewSessionComponent);
  rendered = true;
  component = fixture.componentInstance;
  fixture.detectChanges();
}

/** Reach the private submit() the way expiry and the dialog do. */
const invokeSubmit = (): Promise<void> =>
  (component as unknown as { submit: () => Promise<void> }).submit();

/**
 * Saves are serialized per question, so the request is issued a microtask after
 * the click. A gated Subject must not emit before that subscription exists.
 */
const settleMicrotasks = async (): Promise<void> => {
  await Promise.resolve();
  await Promise.resolve();
};

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
  api = {
    saveAnswer: jest.fn(),
    submitSession: jest.fn(),
    resumeSession: jest.fn(),
    setReviewFlag: jest.fn(),
    getResult: jest.fn()
  };

  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    imports: [InterviewSessionComponent],
    providers: [
      provideRouter([]),
      provideNoopAnimations(),
      BackendInterviewSessionService,
      InterviewSessionReferenceStorage,
      BackendInterviewTimerService,
      BackendInterviewResultService,
      InterviewHistoryService,
      { provide: InterviewApiService, useValue: api }
    ]
  });
  router = TestBed.inject(Router);
  jest.spyOn(router, 'navigate').mockResolvedValue(true);
});
afterEach(() => {
  // The display countdown runs on a real interval; without a destroy it keeps
  // ticking after the test and jest reports a leaked worker handle.
  if (rendered) {
    fixture.destroy();
    rendered = false;
  }
  sessionStorage.clear();
});

describe('rendering', () => {
  it('renders the hydrated question text', () => {
    render();
    expect(
      fixture.nativeElement.querySelector('.interview-question').textContent
    ).toContain('Which answer is correct?');
  });

  it('does NOT resume again — the guard already hydrated', () => {
    render();
    expect(api.resumeSession).not.toHaveBeenCalled();
  });

  it('renders a SINGLE question as radios', () => {
    render();
    expect(
      fixture.nativeElement.querySelectorAll('input[type="radio"]').length
    ).toBe(2);
  });

  it('renders a MULTIPLE question as checkboxes, with no correctness present', () => {
    render();
    component.onNavigate(1);
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelectorAll('input[type="checkbox"]').length
    ).toBe(3);
    expect(component.questionType()).toBe('multiple');
    expect(JSON.stringify(component.currentOptions())).not.toContain('correct');
  });

  it('renders TRUE/FALSE as single-select', () => {
    render();
    component.onNavigate(2);
    fixture.detectChanges();
    expect(component.questionType()).toBe('trueFalse');
    expect(
      fixture.nativeElement.querySelectorAll('input[type="radio"]').length
    ).toBe(2);
  });

  it('renders no explanation and no correctness classes', () => {
    render();
    const html = fixture.nativeElement.innerHTML as string;
    expect(html).not.toMatch(/correct-option|incorrect-option|explanation/);
  });

  it('restores saved answers and preserves question/option order', () => {
    render(new Map([['rxjs:q:1', [201, 203]]]));
    expect(component.questions().map((q) => q.questionId)).toEqual([
      'rxjs:q:0',
      'rxjs:q:1',
      'signals:q:0'
    ]);
    component.onNavigate(1);
    expect(component.selectedIds()).toEqual([201, 203]);
    expect(component.currentOptions().map((o) => o.optionId)).toEqual([
      201, 202, 203
    ]);
  });

  it('answered count and paginator markers use CONFIRMED answers', () => {
    render(new Map([['rxjs:q:1', [201]]]));
    expect(component.answeredCount()).toBe(1);
    expect([...component.answeredIndices()]).toEqual([1]);
  });

  /**
   * CONFIRMED, 2026-10-17: arriving here from a route whose own focused
   * control triggers the navigation (e.g. the Builder's "View Certificate"
   * link) leaves focus on `document.body` with nothing claiming it —
   * traced via real focus events, not assumed. Narrator then finishes
   * whatever it had queued for the PREVIOUS screen's focused element,
   * since nothing here issues a real focus event to interrupt it
   * (`aria-live="polite"` only queues politely; it never interrupts).
   * This asserts the fix: the question heading receives DOM focus once a
   * real question renders, giving Narrator a genuine new target.
   */
  const titleEl = (): HTMLElement =>
    fixture.nativeElement.querySelector('.interview-session__title');
  const questionEl = (): HTMLElement =>
    fixture.nativeElement.querySelector('.interview-question');
  const settleRender = (): void => {
    fixture.detectChanges();
    TestBed.inject(ApplicationRef).tick();
  };
  /** Park focus on a neutral element so a focus move is visible. */
  const parkFocus = (): HTMLButtonElement => {
    const other = document.createElement('button');
    document.body.appendChild(other);
    other.focus();
    return other;
  };

  it('moves focus to the QUESTION TEXT once the first question renders (start)', () => {
    render();
    expect(document.activeElement).toBe(questionEl());
    expect(questionEl().textContent).toContain(QUESTIONS[0]!.questionText);
    expect(questionEl().tagName).toBe('H3');
    expect(questionEl().getAttribute('tabindex')).toBe('-1');
  });

  it('does not focus the "Angular Assessment" heading, the full screen button or an option', () => {
    render();
    expect(titleEl().textContent).toContain('Angular Assessment');
    expect(document.activeElement).not.toBe(titleEl());
    expect(document.activeElement).not.toBe(
      fixture.nativeElement.querySelector('.ai-fullscreen-btn')
    );
    expect(
      (document.activeElement as HTMLElement).closest('aqp-interview-options')
    ).toBeNull();
  });

  it('a RESUMED assessment focuses the question text of the question it resumes at, not the first one or the heading', () => {
    backend = TestBed.inject(BackendInterviewSessionService);
    backend.activateCreatedSession(session(), TOKEN);
    backend.setCurrentIndex(2); // what hydrating a saved reference does before the page renders
    fixture = TestBed.createComponent(InterviewSessionComponent);
    rendered = true;
    component = fixture.componentInstance;
    fixture.detectChanges();
    expect(component.currentIndex()).toBe(2);
    expect(document.activeElement).toBe(questionEl());
    expect(questionEl().textContent).toContain(QUESTIONS[2]!.questionText);
    expect(document.activeElement).not.toBe(titleEl());
  });

  it('focuses the question WITHOUT scrolling (the page is already at the top)', () => {
    const spy = jest.spyOn(HTMLElement.prototype, 'focus');
    render();
    const onQuestion = spy.mock.instances
      .map((el, i) => ({ el: el as unknown as HTMLElement, args: spy.mock.calls[i] }))
      .filter((c) => c.el === questionEl());
    expect(onQuestion.length).toBe(1);
    expect(onQuestion[0]!.args[0]).toEqual({ preventScroll: true });
    spy.mockRestore();
  });

  it('moves focus to the question text after every question change (Next, Previous), once rendered', () => {
    render();
    const other = parkFocus();
    component.onNavigate(1);
    settleRender();
    expect(document.activeElement).toBe(questionEl());
    expect(
      fixture.nativeElement.querySelector('.interview-question').textContent
    ).toContain(QUESTIONS[1]!.questionText);

    other.focus();
    component.onNavigate(0);
    settleRender();
    expect(document.activeElement).toBe(questionEl());
    expect(
      fixture.nativeElement.querySelector('.interview-question').textContent
    ).toContain(QUESTIONS[0]!.questionText);
    other.remove();
  });

  it('moves focus to the question text when the Next / Previous buttons and a paginator number are used', () => {
    render(new Map([['rxjs:q:0', [101]]])); // Next needs an answer on the current question
    const root = fixture.nativeElement as HTMLElement;
    const byLabel = (l: string): HTMLButtonElement | null =>
      root.querySelector(`button[aria-label^="${l}"]`);

    const next = byLabel('Next question')!;
    next.focus();
    next.click();
    settleRender();
    expect(component.currentIndex()).toBe(1);
    expect(document.activeElement).toBe(questionEl());

    const prev = byLabel('Previous question')!;
    prev.focus();
    prev.click();
    settleRender();
    expect(component.currentIndex()).toBe(0);
    expect(document.activeElement).toBe(questionEl());

    const numbered = byLabel('Go to question 2')!;
    numbered.focus();
    numbered.click();
    settleRender();
    expect(component.currentIndex()).toBe(1);
    expect(document.activeElement).toBe(questionEl());
  });

  it('moves focus to the question text when the arrow-key shortcuts change the question', () => {
    render(new Map([['rxjs:q:0', [101]]]));
    const other = parkFocus();
    component.onGlobalKey(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    settleRender();
    expect(component.currentIndex()).toBe(1);
    expect(document.activeElement).toBe(questionEl());

    other.focus();
    component.onGlobalKey(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
    settleRender();
    expect(component.currentIndex()).toBe(0);
    expect(document.activeElement).toBe(questionEl());
    other.remove();
  });

  it('delivers a real focus event for EVERY question change, also when the question text already has focus (arrow key pressed repeatedly)', () => {
    render(new Map([['rxjs:q:0', [101]]]));
    const q = questionEl();
    expect(document.activeElement).toBe(q);
    const events: string[] = [];
    q.addEventListener('focus', () => events.push('focus'));
    q.addEventListener('blur', () => events.push('blur'));
    component.onGlobalKey(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    settleRender();
    expect(component.currentIndex()).toBe(1);
    expect(document.activeElement).toBe(q);
    expect(q.textContent).toContain(QUESTIONS[1]!.questionText);
    expect(events).toEqual(['blur', 'focus']); // not a silent no-op: Narrator gets a new focus event
    component.onGlobalKey(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
    settleRender();
    expect(component.currentIndex()).toBe(0);
    expect(events).toEqual(['blur', 'focus', 'blur', 'focus']);
  });

  it('the question text is focused once per change (no double focus) and the focus never lands on the old heading in between', () => {
    render(new Map([['rxjs:q:0', [101]]]));
    const spy = jest.spyOn(HTMLElement.prototype, 'focus');
    const other = parkFocus();
    spy.mockClear();
    component.onNavigate(1);
    settleRender();
    const targets = (spy.mock.instances as unknown as HTMLElement[]).filter(
      (el) => el !== other
    );
    expect(targets).toEqual([questionEl()]);
    spy.mockRestore();
    other.remove();
  });

  it('does not steal focus when the active question has not changed (re-render, same question)', () => {
    render();
    const other = parkFocus();
    settleRender();
    expect(document.activeElement).toBe(other);
    other.remove();
  });

  it('does not move focus when navigating to the question that is already active', () => {
    render();
    const other = parkFocus();
    component.onNavigate(component.currentIndex());
    settleRender();
    expect(document.activeElement).toBe(other);
    other.remove();
  });

  it('does not steal focus on answer selection, Mark for Review or timer updates', async () => {
    render();
    const other = parkFocus();
    const promise = component.onSelectionChange([101]);
    api.saveAnswer.mockReturnValue(of(saved('rxjs:q:0', [101])));
    await settleMicrotasks();
    settleRender();
    await component.toggleMarkForReview();
    settleRender();
    TestBed.inject(BackendInterviewTimerService);
    settleRender();
    expect(document.activeElement).toBe(other);
    void promise;
    other.remove();
  });

  it('does not steal focus on a theme change', () => {
    render();
    const other = parkFocus();
    document.documentElement.setAttribute('data-theme', 'dark');
    settleRender();
    document.documentElement.removeAttribute('data-theme');
    expect(document.activeElement).toBe(other);
    other.remove();
  });

  it('keeps the heading out of the Tab order and without a duplicate live region', () => {
    render();
    expect(titleEl().getAttribute('tabindex')).toBe('-1');
    expect(titleEl().hasAttribute('aria-live')).toBe(false);
    const questionHeading = fixture.nativeElement.querySelector(
      '.interview-question'
    ) as HTMLElement;
    expect(questionHeading.getAttribute('tabindex')).toBe('-1');
    expect(questionHeading.hasAttribute('aria-live')).toBe(false);
  });
});

describe('code snippet', () => {
  it('does not render aqp-code-snippet when the question has none', () => {
    render();
    expect(fixture.nativeElement.querySelector('aqp-code-snippet')).toBeNull();
  });

  it('renders aqp-code-snippet with the question when present', () => {
    backend = TestBed.inject(BackendInterviewSessionService);
    backend.activateCreatedSession(
      {
        ...session(),
        questions: [
          {
            ...QUESTIONS[0]!,
            codeSnippet: {
              language: 'typescript',
              code: 'const x = 1;',
              filename: 'x.ts'
            }
          },
          ...QUESTIONS.slice(1)
        ]
      },
      TOKEN
    );
    fixture = TestBed.createComponent(InterviewSessionComponent);
    rendered = true;
    component = fixture.componentInstance;
    fixture.detectChanges();

    const snippetEl = fixture.nativeElement.querySelector('aqp-code-snippet');
    expect(snippetEl).not.toBeNull();
    expect(snippetEl.textContent).toContain('const x = 1;');
  });
});

describe('saving', () => {
  it('shows the optimistic selection immediately, then the canonical value', async () => {
    render();
    api.saveAnswer.mockReturnValue(of(saved('rxjs:q:0', [101])));

    const promise = component.onSelectionChange([101]);
    expect(component.selectedIds()).toEqual([101]);
    await promise;
    fixture.detectChanges();

    expect(api.saveAnswer).toHaveBeenCalledWith(
      'is_1',
      TOKEN,
      'rxjs:q:0',
      [101]
    );
    expect(component.answeredCount()).toBe(1);
  });

  it('shows a saving indicator and blocks navigation while pending', async () => {
    render();
    const gate = new Subject<SaveInterviewAnswerResponse>();
    api.saveAnswer.mockReturnValue(gate);

    const promise = component.onSelectionChange([101]);
    await settleMicrotasks();
    fixture.detectChanges();

    expect(component.isSavingCurrent()).toBe(true);
    expect(component.navigationBlocked()).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('Saving');
    expect(fixture.nativeElement.querySelector('.interview-save--pending')).not.toBeNull();

    gate.next(saved('rxjs:q:0', [101]));
    gate.complete();
    await promise;
    fixture.detectChanges();

    expect(component.navigationBlocked()).toBe(false);
  });

  it('reserves the space of the Saving line at all times, so the status appearing never changes the layout (full screen centres the page)', () => {
    render();
    const slot = fixture.nativeElement.querySelector('.interview-save-slot') as HTMLElement;
    expect(slot).not.toBeNull();
    const sizer = slot.querySelector('.interview-save--sizer') as HTMLElement;
    expect(sizer.getAttribute('aria-hidden')).toBe('true'); // never announced and not in the accessibility tree
    expect(slot.querySelector('[role="status"], [role="alert"]')).toBeNull(); // idle: no live region content
  });

  it('blocks paginator, keyboard and submit while a save is pending', async () => {
    render();
    const gate = new Subject<SaveInterviewAnswerResponse>();
    api.saveAnswer.mockReturnValue(gate);
    const promise = component.onSelectionChange([101]);
    await settleMicrotasks();
    fixture.detectChanges();

    component.onNavigate(2);
    expect(component.currentIndex()).toBe(0);

    component.onGlobalKey(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    expect(component.currentIndex()).toBe(0);

    component.onShowResults();
    expect(api.submitSession).not.toHaveBeenCalled();

    gate.next(saved('rxjs:q:0', [101]));
    gate.complete();
    await promise;
  });

  it('ROLLS BACK to the confirmed answer, flags it and BLOCKS navigation when a save fails', async () => {
    render(new Map([['rxjs:q:0', [101]]]));
    api.saveAnswer.mockReturnValue(
      throwError(() => new InterviewApiError('BACKEND_UNAVAILABLE', 0))
    );

    await component.onSelectionChange([102]);
    fixture.detectChanges();

    // The screen shows the SERVER's answer — never an unsaved one.
    expect(component.selectedIds()).toEqual([101]);
    expect(backend.confirmedAnswers().get('rxjs:q:0')).toEqual([101]);
    expect(component.hasFailedCurrent()).toBe(true);
    expect(component.navigationBlocked()).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('could not be saved');
    // ...and there is no Undo: the confirmed state is already what is rendered.
    expect(fixture.nativeElement.textContent).not.toContain('Undo');
  });

  it('retry resends the INTENDED selection and unblocks on success', async () => {
    render(new Map([['rxjs:q:0', [101]]]));
    api.saveAnswer.mockReturnValueOnce(
      throwError(() => new InterviewApiError('BACKEND_UNAVAILABLE', 0))
    );
    await component.onSelectionChange([102]);
    expect(component.selectedIds()).toEqual([101]);
    expect(component.navigationBlocked()).toBe(true);

    api.saveAnswer.mockReturnValue(of(saved('rxjs:q:0', [102])));
    await component.retrySave();
    fixture.detectChanges();

    // [102] came from internal retry state, not from what was on screen.
    expect(api.saveAnswer).toHaveBeenLastCalledWith(
      'is_1',
      TOKEN,
      'rxjs:q:0',
      [102]
    );
    expect(component.selectedIds()).toEqual([102]);
    expect(component.hasFailedCurrent()).toBe(false);
    expect(component.navigationBlocked()).toBe(false);
    expect(fixture.nativeElement.textContent).not.toContain(
      'could not be saved'
    );
  });

  it('a newer selection supersedes the failed retry intent', async () => {
    render(new Map([['rxjs:q:0', [101]]]));
    api.saveAnswer.mockReturnValueOnce(
      throwError(() => new InterviewApiError('BACKEND_UNAVAILABLE', 0))
    );
    await component.onSelectionChange([102]);

    api.saveAnswer.mockReturnValue(of(saved('rxjs:q:0', [101])));
    await component.onSelectionChange([101]);

    api.saveAnswer.mockClear();
    await component.retrySave();

    expect(api.saveAnswer).not.toHaveBeenCalled(); // no stale [102] resend
    expect(component.selectedIds()).toEqual([101]);
    expect(component.navigationBlocked()).toBe(false);
  });

  it('a FAILED save leaves no paginator marker', async () => {
    render();
    api.saveAnswer.mockReturnValue(
      throwError(() => new InterviewApiError('BACKEND_UNAVAILABLE', 0))
    );
    await component.onSelectionChange([101]);
    expect([...component.answeredIndices()]).toEqual([]);
  });
});

describe('navigation', () => {
  it('opens at the TOP (arriving from the long builder page) and then focuses the question text', () => {
    const scrollTo = jest
      .spyOn(window, 'scrollTo')
      .mockImplementation(() => undefined);
    render();
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, left: 0 });
    expect(document.activeElement).toBe(
      fixture.nativeElement.querySelector('.interview-question')
    );
    scrollTo.mockRestore();
  });

  it('a Back/Forward (popstate) return keeps the browser own scroll position', () => {
    const scrollTo = jest
      .spyOn(window, 'scrollTo')
      .mockImplementation(() => undefined);
    jest
      .spyOn(TestBed.inject(Router), 'currentNavigation')
      .mockReturnValue({ trigger: 'popstate' } as never);
    render();
    expect(scrollTo).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(
      fixture.nativeElement.querySelector('.interview-question')
    ); // focus is unaffected
    scrollTo.mockRestore();
  });

  it('persists the current index through the service', () => {
    render(new Map([['rxjs:q:0', [101]]]));
    component.onNavigate(1);
    expect(component.currentIndex()).toBe(1);
    expect(
      TestBed.inject(InterviewSessionReferenceStorage).read()?.currentIndex
    ).toBe(1);
  });

  it('forward and backward keyboard navigation never depend on whether the question is answered', () => {
    render();
    component.onGlobalKey(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    expect(component.currentIndex()).toBe(1); // unanswered question 1: forward still works
    component.onGlobalKey(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
    expect(component.currentIndex()).toBe(0);
  });

  it('repeated non-sequential navigation reaches every question (answered, unanswered, skipped), keeping answers, the timer and the question focus', async () => {
    render(new Map([['rxjs:q:0', [101]]]));
    const timer = TestBed.inject(BackendInterviewTimerService);
    const remaining = timer.remainingSeconds();
    const heading = (): HTMLElement =>
      fixture.nativeElement.querySelector('.interview-question');
    const root = fixture.nativeElement as HTMLElement;
    const goTo = (n: number): void => {
      const btn = root.querySelector<HTMLButtonElement>(
        `button.pg-page[data-index="${n - 1}"]`
      );
      expect(btn).not.toBeNull();
      expect(btn!.disabled).toBe(false);
      btn!.focus();
      btn!.click();
      fixture.detectChanges();
      TestBed.inject(ApplicationRef).tick();
      expect(component.currentIndex()).toBe(n - 1);
      expect(document.activeElement).toBe(heading());
    };
    // 3 questions: skip 2 (unanswered) going forward, come back, jump again, then step with Next / Prev
    goTo(3);
    goTo(1);
    goTo(2);
    goTo(3);
    goTo(1);
    const next = root.querySelector<HTMLButtonElement>('button.pg-next')!;
    expect(next.disabled).toBe(false); // question 1 is answered, but status never matters
    component.onNavigate(1);
    fixture.detectChanges();
    expect(
      root.querySelector<HTMLButtonElement>('button.pg-next')!.disabled
    ).toBe(false); // unanswered question 2
    expect(backend.confirmedAnswers().get('rxjs:q:0')).toEqual([101]);
    expect(timer.remainingSeconds()).toBe(remaining);
    expect(api.saveAnswer).not.toHaveBeenCalled();
  });
});

describe('Narrator text: Time remaining, Question X of Y and Focus changes are one stop each', () => {
  const root = (): HTMLElement => fixture.nativeElement as HTMLElement;
  const group = (sel: string): HTMLElement =>
    root().querySelector(sel) as HTMLElement;
  const exposed = (sel: string): string[] =>
    [...group(sel).querySelectorAll('.intro-exposed-text')].map(
      (n) => n.textContent ?? ''
    );
  const hiddenVisible = (sel: string): HTMLElement =>
    group(sel).querySelector('[data-intro-visible]') as HTMLElement;
  const loseFocus = (): void => {
    window.dispatchEvent(new Event('blur'));
    fixture.detectChanges();
  };

  it('Time remaining: one NON-focusable named image (not a button), named by ONE label in minutes and seconds, visible text hidden', () => {
    render();
    const timer = group('.interview-timer');
    expect(timer.tagName).toBe('SPAN');
    expect(timer.getAttribute('role')).toBe('img');
    expect(timer.getAttribute('aria-label')).toBe('Time Remaining: 15 minutes');
    expect(component.timerAccessibleLabel()).toBe('Time Remaining: 15 minutes');
    const parts = Array.from(timer.children) as HTMLElement[];
    expect(parts.map((p) => p.getAttribute('aria-hidden'))).toEqual([
      'true',
      'true'
    ]);
    expect(parts.map((p) => p.textContent?.trim())).toEqual([
      'Time Remaining',
      '15:00'
    ]); // the visible text stays MM:SS
    expect(timer.querySelector('.intro-exposed-text')).toBeNull(); // no duplicate accessible text
    // not focusable: no Tab stop, and so never the "focused control" whose changing name Narrator would re-speak
    expect(timer.hasAttribute('tabindex')).toBe(false);
    expect(timer.querySelector('button, a, [tabindex]')).toBeNull();
  });

  it('Time remaining: the name tracks the countdown (always current) and is not a live region', () => {
    render();
    const timer = group('.interview-timer');
    for (const el of [timer, ...Array.from(timer.querySelectorAll('*'))]) {
      expect(el.hasAttribute('aria-live')).toBe(false);
      expect(el.getAttribute('role')).not.toBe('timer');
      expect(el.getAttribute('role')).not.toBe('status');
    }
  });

  it('Question X of Y: one group, one exposed phrase that follows the current question', () => {
    render();
    expect(group('.interview-progress').getAttribute('role')).toBe('group');
    expect(
      hiddenVisible('.interview-progress').getAttribute('aria-hidden')
    ).toBe('true');
    expect(exposed('.interview-progress')).toEqual(['Question 1 of 3']);
    component.onNavigate(2);
    fixture.detectChanges();
    expect(exposed('.interview-progress')).toEqual(['Question 3 of 3']);
    expect(
      hiddenVisible('.interview-progress')
        .textContent?.replace(/\s+/g, ' ')
        .trim()
    ).toBe('Question 3 of 3');
  });

  it('Focus changes recorded: absent until there is one, then one group with one exposed phrase and the live count', () => {
    render();
    expect(root().querySelector('.ai-focus-status')).toBeNull();
    loseFocus();
    expect(exposed('.ai-focus-status')).toEqual(['Focus changes recorded: 1']);
    expect(group('.ai-focus-status').getAttribute('role')).toBe('group');
    expect(group('.ai-focus-status').hasAttribute('aria-live')).toBe(false);
    expect(hiddenVisible('.ai-focus-status').getAttribute('aria-hidden')).toBe(
      'true'
    );
    expect(
      hiddenVisible('.ai-focus-status').textContent?.replace(/\s+/g, ' ').trim()
    ).toBe('Focus changes recorded: 1');
  });

  it('adds no Tab stops and no ARIA beyond the group (no tabindex, aria-label or roles on the exposed text)', () => {
    render();
    loseFocus();
    for (const sel of [
      '.interview-timer',
      '.interview-progress',
      '.ai-focus-status'
    ]) {
      const g = group(sel);
      for (const el of [g, ...Array.from(g.querySelectorAll('*'))]) {
        expect(el.hasAttribute('tabindex')).toBe(false);
      }
      for (const n of Array.from(g.querySelectorAll('.intro-exposed-text'))) {
        expect(n.hasAttribute('role')).toBe(false);
        expect(n.hasAttribute('aria-label')).toBe(false);
      }
    }
  });

  it('keeps the question text focus: none of the three steals it', () => {
    render();
    expect(document.activeElement).toBe(
      root().querySelector('.interview-question')
    );
    loseFocus();
    expect(document.activeElement).toBe(
      root().querySelector('.interview-question')
    );
  });
});

describe('toolbar and footer order: natural DOM order, no CSS ordering', () => {
  const root = (): HTMLElement => fixture.nativeElement as HTMLElement;
  const loseFocus = (): void => {
    window.dispatchEvent(new Event('blur'));
    fixture.detectChanges();
  };

  it('"Focus changes recorded: N" immediately follows "Question X of Y" in the DOM (reading order)', () => {
    render();
    loseFocus();
    const row = root().querySelector('.interview-integrity') as HTMLElement;
    const progress = row.querySelector('.interview-progress') as HTMLElement;
    expect(progress.nextElementSibling).toBe(
      row.querySelector('.ai-focus-status')
    );
    expect(row.querySelector('.ai-mark-review-btn')).toBeNull(); // no longer in the integrity row
  });

  it('Mark for Review is in the footer, below the pagination, before the answered count, with no positive tabindex', () => {
    render();
    const footer = root().querySelector(
      '.interview-session__footer'
    ) as HTMLElement;
    const mark = footer.querySelector(
      '.ai-mark-review-btn'
    ) as HTMLButtonElement;
    const answered = footer.querySelector(
      '.interview-session__progress'
    ) as HTMLElement;
    expect(mark).not.toBeNull();
    expect(footer.firstElementChild).toBe(mark);
    expect(
      mark.compareDocumentPosition(answered) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    const paginator = root().querySelector(
      'aqp-interview-paginator'
    ) as HTMLElement;
    expect(
      paginator.compareDocumentPosition(mark) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    for (const el of Array.from(root().querySelectorAll('[tabindex]'))) {
      expect(Number(el.getAttribute('tabindex'))).toBeLessThanOrEqual(0);
    }
  });

  it('keeps Mark for Review behaviour: accessible name, pressed state, toggling, and disabled only when inputs are locked', async () => {
    render();
    const mark = (): HTMLButtonElement =>
      root().querySelector('.ai-mark-review-btn') as HTMLButtonElement;
    expect(mark().textContent).toContain('Mark for Review');
    expect(mark().getAttribute('aria-pressed')).toBe('false');
    expect(mark().querySelector('mat-icon')?.getAttribute('aria-hidden')).toBe(
      'true'
    );
    expect(mark().disabled).toBe(false);
    api.setReviewFlag.mockReturnValue(
      of({ questionId: 'rxjs:q:0', flagged: true })
    );
    mark().click();
    await settleMicrotasks();
    fixture.detectChanges();
    expect(mark().textContent).toContain('Marked for Review');
    expect(mark().getAttribute('aria-pressed')).toBe('true');
    expect(mark().classList.contains('active')).toBe(true);
  });
});

describe('full screen toggle', () => {
  let fsElement: Element | null;
  const doc = document as unknown as Record<string, unknown>;
  const root = document.documentElement as unknown as Record<string, unknown>;

  const fsChange = (el: Element | null): void => {
    fsElement = el;
    document.dispatchEvent(new Event('fullscreenchange'));
    fixture.detectChanges();
  };
  const btn = (): HTMLButtonElement =>
    fixture.nativeElement.querySelector('.ai-fullscreen-btn');

  beforeEach(() => {
    fsElement = null;
    Object.defineProperty(document, 'fullscreenElement', {
      configurable: true,
      get: () => fsElement
    });
    root['requestFullscreen'] = jest.fn().mockImplementation(() => {
      fsChange(document.documentElement);
      return Promise.resolve();
    });
    doc['exitFullscreen'] = jest.fn().mockImplementation(() => {
      fsChange(null);
      return Promise.resolve();
    });
  });

  afterEach(() => {
    delete root['requestFullscreen'];
    delete doc['exitFullscreen'];
    Object.defineProperty(document, 'fullscreenElement', {
      configurable: true,
      get: () => null
    });
  });

  it('is one toggle: "Enter Full Screen" until fullscreen, then "Exit Full Screen" with its own icon, tooltip', async () => {
    render();
    expect(btn().textContent).toContain('Enter Full Screen');
    expect(btn().querySelector('mat-icon')?.textContent?.trim()).toBe(
      'fullscreen'
    );
    const describedBy = (): string => {
      const ids = (btn().getAttribute('aria-describedby') ?? '')
        .split(' ')
        .filter(Boolean);
      return ids
        .map((id) => document.getElementById(id)?.textContent ?? '')
        .join(' ');
    };
    expect(component.fullscreenTooltip()).toBe('Enter full screen');
    expect(describedBy()).toContain('Enter full screen');

    btn().click();
    await settleMicrotasks();
    fixture.detectChanges();
    expect(btn().textContent).toContain('Exit Full Screen');
    expect(btn().querySelector('mat-icon')?.textContent?.trim()).toBe(
      'fullscreen_exit'
    );
    expect(component.fullscreenTooltip()).toBe('Exit full screen');
    expect(describedBy()).toContain('Exit full screen');
    expect(describedBy()).not.toContain('recorded');
    expect(
      fixture.nativeElement
        .querySelector('.ai-fullscreen-on')
        ?.getAttribute('role')
    ).toBe('status');
  });

  it('keeps the SAME button element across toggles so keyboard focus is not lost', async () => {
    render();
    const before = btn();
    before.focus();
    before.click();
    await settleMicrotasks();
    fixture.detectChanges();
    expect(btn()).toBe(before);
    expect(document.activeElement).toBe(before);
  });

  it('Exit Full Screen leaves full screen: NOT counted as a focus change and NO warning dialog', async () => {
    render();
    fsChange(document.documentElement); // already in full screen
    expect(btn().textContent).toContain('Exit Full Screen');
    const integrity = TestBed.inject(AssessmentIntegrityService);
    const warned = jest.fn();
    integrity.warningOnReturn$.subscribe(warned);

    btn().click();
    await settleMicrotasks();
    fixture.detectChanges();
    expect(doc['exitFullscreen']).toHaveBeenCalledTimes(1);
    expect(integrity.focusLossCount()).toBe(0);
    expect(integrity.warningPending()).toBe(false);
    expect(warned).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('.ai-focus-status')).toBeNull();
    expect(btn().textContent).toContain('Enter Full Screen');
  });

  it('leaving full screen with Esc / F11 (not the button) is not an integrity event either, and the button follows', () => {
    render();
    fsChange(document.documentElement);
    expect(btn().textContent).toContain('Exit Full Screen');
    fsChange(null); // Esc
    expect(btn().textContent).toContain('Enter Full Screen');
    expect(fixture.nativeElement.querySelector('.ai-fullscreen-on')).toBeNull();
    const integrity = TestBed.inject(AssessmentIntegrityService);
    expect(integrity.focusLossCount()).toBe(0);
    expect(integrity.warningPending()).toBe(false);
    expect(fixture.nativeElement.querySelector('.ai-focus-status')).toBeNull();
  });

  it('after leaving full screen, a genuine tab switch is still counted and shown', () => {
    render();
    fsChange(document.documentElement);
    fsChange(null); // Esc
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      get: () => 'hidden'
    });
    document.dispatchEvent(new Event('visibilitychange'));
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      get: () => 'visible'
    });
    fixture.detectChanges();
    expect(TestBed.inject(AssessmentIntegrityService).focusLossCount()).toBe(1);
    expect(
      fixture.nativeElement.querySelector('.ai-focus-status')?.textContent
    ).toContain('1');
  });

  it('does not touch the current question, selected answers or the timer', async () => {
    render(new Map([['rxjs:q:0', [101]]]));
    const timer = TestBed.inject(BackendInterviewTimerService);
    const before = {
      index: component.currentIndex(),
      remaining: timer.remainingSeconds(),
      saves: api.saveAnswer.mock.calls.length
    };
    btn().click();
    await settleMicrotasks();
    fixture.detectChanges();
    btn().click();
    await settleMicrotasks();
    fixture.detectChanges();
    expect(component.currentIndex()).toBe(before.index);
    expect(timer.remainingSeconds()).toBe(before.remaining);
    expect(api.saveAnswer.mock.calls.length).toBe(before.saves);
    expect(backend.confirmedAnswers().get('rxjs:q:0')).toEqual([101]);
  });

  it('shows no toggle where full screen is unsupported', () => {
    delete root['requestFullscreen'];
    render();
    expect(btn()).toBeNull();
  });
});

describe('timer', () => {
  it('starts from the SERVER remaining seconds, not a full restart', () => {
    render();
    const timer = TestBed.inject(BackendInterviewTimerService);
    expect(timer.remainingSeconds()).toBe(900);
    expect(timer.durationSeconds()).toBe(900);
  });

  it('has no pause/resume — the server deadline never stops', () => {
    const timer = TestBed.inject(
      BackendInterviewTimerService
    ) as unknown as Record<string, unknown>;
    expect(timer['pause']).toBeUndefined();
    expect(timer['resume']).toBeUndefined();
  });
});

describe('submission', () => {
  it('submits through the backend and navigates to results', async () => {
    render();
    api.submitSession.mockReturnValue(of({ sessionId: 'is_1' }));

    await invokeSubmit();

    // Only the id and token — no answers, score or reason.
    expect(api.submitSession).toHaveBeenCalledWith('is_1', TOKEN);
    expect(api.submitSession).toHaveBeenCalledTimes(1);
    expect(router.navigate).toHaveBeenCalledWith([
      '/interview/results',
      'is_1'
    ]);
  });

  it('suppresses duplicate submissions', async () => {
    render();
    api.submitSession.mockReturnValue(of({ sessionId: 'is_1' }));
    await Promise.all([invokeSubmit(), invokeSubmit()]);
    expect(api.submitSession).toHaveBeenCalledTimes(1);
  });

  it('a failed save blocks submission', async () => {
    render();
    api.saveAnswer.mockReturnValue(
      throwError(() => new InterviewApiError('BACKEND_UNAVAILABLE', 0))
    );
    await component.onSelectionChange([101]);

    component.onShowResults();
    expect(api.submitSession).not.toHaveBeenCalled();
  });

  it('EXPIRY submits once and never sends submittedByExpiry', async () => {
    render();
    api.submitSession.mockReturnValue(of({ sessionId: 'is_1' }));

    TestBed.inject(BackendInterviewTimerService).syncFromServer(0, 900);
    await Promise.resolve();
    await Promise.resolve();

    expect(api.submitSession).toHaveBeenCalledTimes(1);
    expect(api.submitSession).toHaveBeenCalledWith('is_1', TOKEN);
  });

  it('a backend outage keeps the session locked and offers retry', async () => {
    render();
    api.submitSession.mockReturnValue(
      throwError(() => new InterviewApiError('BACKEND_UNAVAILABLE', 0))
    );

    await invokeSubmit();
    fixture.detectChanges();

    expect(component.submitError()).toBeTruthy();
    expect(router.navigate).not.toHaveBeenCalledWith([
      '/interview/results',
      'is_1'
    ]);
    expect(
      TestBed.inject(InterviewSessionReferenceStorage).read()
    ).not.toBeNull();
  });

  it('the result is held in memory only — never written to storage', async () => {
    render();
    api.submitSession.mockReturnValue(
      of({ sessionId: 'is_1', total: 3, correct: 2 })
    );
    await invokeSubmit();

    expect(JSON.stringify(localStorage)).not.toContain('correctOptionIds');
    const raw = sessionStorage.getItem('interviewSessionRef:v2') ?? '';
    expect(Object.keys(JSON.parse(raw)).sort()).toEqual([
      'currentIndex',
      'sessionId',
      'sessionToken',
      'version'
    ]);
  });
});

describe('storage security during an active session', () => {
  it('only the minimal v2 reference is stored', () => {
    render(new Map([['rxjs:q:0', [101]]]));
    const raw = sessionStorage.getItem('interviewSessionRef:v2') ?? '';
    for (const banned of [
      'questions',
      'options',
      'answers',
      'correct',
      'correctOptionIds',
      'explanation',
      'GeneratedAssessment',
      'result',
      'score',
      'durationSeconds',
      'expiresAt'
    ]) {
      expect(raw).not.toContain(banned);
    }
    expect(sessionStorage.getItem('interviewSession')).toBeNull();
  });
});

/**
 * "Try Again" after the backend was unreachable. The retry re-runs the resume,
 * and the answer may now be "this session is already over" — either submitted
 * (409 CONFLICT) or past its deadline and never finalized (409 SESSION_EXPIRED).
 * Neither may leave the user on the error card or, worse, on a permanent
 * "Preparing interview…": each is confirmed by the authenticated result and
 * forwarded to Results exactly once.
 */
describe('recovering a finished session from the retry state', () => {
  const finished = (): InterviewResultViewModel => ({
    sessionId: 'is_1',
    submittedAtMs: Date.parse('2026-08-01T12:00:00.000Z'),
    submittedByExpiry: false,
    total: 10,
    answered: 9,
    unanswered: 1,
    correct: 7,
    incorrect: 2,
    percentage: 70,
    durationSeconds: 900,
    timeUsedSeconds: 540,
    config: {
      mode: 'custom',
      difficulty: 'beginner',
      topicIds: ['rxjs'],
      questionCount: 10
    },
    byTopic: [
      {
        topicId: 'rxjs',
        title: 'RxJS',
        correct: 7,
        incorrect: 2,
        unanswered: 1,
        total: 10,
        percentage: 70
      }
    ],
    review: [
      {
        questionId: 'rxjs:q:0',
        sourceQuizId: 'rxjs',
        questionText: 'Q?',
        type: 'single',
        options: [
          { optionId: 1, text: 'A' },
          { optionId: 2, text: 'B' }
        ],
        selectedOptionIds: [1],
        correctOptionIds: [1],
        explanation: 'Because.',
        isCorrect: true,
        isAnswered: true,
        flagged: false
      }
    ]
  });

  const unreachable = () =>
    throwError(() => new InterviewApiError('BACKEND_UNAVAILABLE', 0));
  const conflict = () =>
    throwError(() => new InterviewApiError('CONFLICT', 409));
  const expired = () =>
    throwError(() => new InterviewApiError('SESSION_EXPIRED', 409));

  /** The guard let the component through in the error state (backend was down). */
  async function renderInErrorState(): Promise<void> {
    TestBed.inject(InterviewSessionReferenceStorage).write('is_1', TOKEN, 0);
    api.resumeSession.mockReturnValue(unreachable());
    backend = TestBed.inject(BackendInterviewSessionService);
    await backend.resumeFromStoredReference();

    fixture = TestBed.createComponent(InterviewSessionComponent);
    rendered = true;
    component = fixture.componentInstance;
    fixture.detectChanges();
    expect(backend.status()).toBe('error');
  }

  const text = () => fixture.nativeElement.textContent as string;

  it.each([
    ['submitted (CONFLICT)', conflict],
    ['expired and never finalized (SESSION_EXPIRED)', expired]
  ])(
    '%s: confirmed by the result, then ONE navigation to Results for the right session',
    async (_label, resume) => {
      await renderInErrorState();
      api.resumeSession.mockReturnValue(resume());
      api.getResult.mockReturnValue(of(finished()));

      await component.retryResume();

      expect(router.navigate).toHaveBeenCalledTimes(1);
      expect(router.navigate).toHaveBeenCalledWith([
        '/interview/results',
        'is_1'
      ]);
      expect(api.getResult).toHaveBeenCalledTimes(1);
      expect(component.retrying()).toBe(false);
    }
  );

  it.each([
    [
      'a 409 from the result endpoint (the session is really still running)',
      () => conflict()
    ],
    [
      'a 500',
      () => throwError(() => new InterviewApiError('BACKEND_UNAVAILABLE', 500))
    ],
    ['a network failure', () => unreachable()]
  ])(
    'an unconfirmed finish (%s): no navigation, and the retry card stays usable — never "Preparing…"',
    async (_label, resultError) => {
      await renderInErrorState();
      api.resumeSession.mockReturnValue(expired());
      api.getResult.mockReturnValue(resultError());

      await component.retryResume();
      fixture.detectChanges();

      expect(router.navigate).not.toHaveBeenCalled();
      expect(component.retrying()).toBe(false);
      expect(backend.status()).toBe('error');
      expect(
        fixture.nativeElement.querySelector('.interview-unavailable')
      ).not.toBeNull();
      expect(text()).not.toContain('Preparing interview');
      // …and it can be retried again, once per click.
      api.resumeSession.mockClear();
      await component.retryResume();
      expect(api.resumeSession).toHaveBeenCalledTimes(1);
    }
  );

  it('a dead credential found while confirming goes to the builder, not Results', async () => {
    await renderInErrorState();
    api.resumeSession.mockReturnValue(conflict());
    api.getResult.mockReturnValue(
      throwError(() => new InterviewApiError('UNAUTHORIZED', 401))
    );

    await component.retryResume();

    expect(router.navigate).toHaveBeenCalledTimes(1);
    expect(router.navigate).toHaveBeenCalledWith(['/interview']);
  });

  it('a double click sends ONE resume request and produces ONE navigation', async () => {
    await renderInErrorState();
    api.resumeSession.mockClear();
    api.resumeSession.mockReturnValue(expired());
    api.getResult.mockReturnValue(of(finished()));

    await Promise.all([component.retryResume(), component.retryResume()]);

    expect(api.resumeSession).toHaveBeenCalledTimes(1);
    expect(api.getResult).toHaveBeenCalledTimes(1);
    expect(router.navigate).toHaveBeenCalledTimes(1);
  });

  it('a component destroyed while the retry is in flight causes no late navigation', async () => {
    await renderInErrorState();
    const resume$ = new Subject<InterviewSessionViewModel>();
    api.resumeSession.mockReturnValue(resume$);
    api.getResult.mockReturnValue(of(finished()));

    const pending = component.retryResume();
    fixture.destroy();
    rendered = false;
    resume$.error(new InterviewApiError('CONFLICT', 409));
    await pending;

    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('an ACTIVE resume from the retry state just restarts the display timer: no result request, no navigation', async () => {
    await renderInErrorState();
    api.resumeSession.mockReturnValue(of(session()));

    await component.retryResume();

    expect(backend.status()).toBe('active');
    expect(api.getResult).not.toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  /**
   * The retry card is ONE card with two truthful messages. "Cannot reach the
   * interview service" is right when the resume request failed; it is wrong when
   * the service answered and the interview's state is what could not be
   * confirmed. Wording is asserted as a literal on purpose — a copy change must
   * fail here rather than pass through a shared constant.
   */
  describe('retry card wording', () => {
    const UNCONFIRMED =
      'We couldn’t confirm the status of this interview. Please try again.';
    const NETWORK =
      'Cannot reach the interview service. Your assessment is safe — check your connection and try again.';

    const server500 = () =>
      throwError(() => new InterviewApiError('BACKEND_UNAVAILABLE', 500));
    const notFound = () =>
      throwError(() => new InterviewApiError('UNAUTHORIZED', 404));
    const unauthorized = () =>
      throwError(() => new InterviewApiError('UNAUTHORIZED', 401));

    const settle = async (): Promise<void> => {
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
      fixture.detectChanges();
    };
    const cardText = (): string =>
      (
        fixture.nativeElement.querySelector('.interview-unavailable__text')
          ?.textContent ?? ''
      )
        .replace(/\s+/g, ' ')
        .trim();
    const card = (): HTMLElement | null =>
      fixture.nativeElement.querySelector('.interview-unavailable');
    const tryAgain = (): HTMLButtonElement =>
      fixture.nativeElement.querySelector(
        '.interview-unavailable .show-results-btn'
      );

    /** What the user sees after the retry, given how the two calls answer. */
    async function retryWith(
      resume: () => unknown,
      result?: () => unknown
    ): Promise<void> {
      await renderInErrorState();
      expect(cardText()).toBe(NETWORK); // the starting point is a genuine outage
      api.resumeSession.mockReturnValue(resume());
      if (result) api.getResult.mockReturnValue(result());
      await component.retryResume();
      await settle();
    }

    describe.each([
      ['submitted (CONFLICT)', conflict],
      ['expired and never finalized (SESSION_EXPIRED)', expired]
    ])('resume says %s, but the result cannot confirm it', (_label, resume) => {
      it.each([
        ['result 500', server500],
        ['a network failure', unreachable],
        ['result 409 (still running — contradicts the resume)', conflict]
      ])(
        '%s → the accurate "could not confirm" wording, not a connectivity claim',
        async (_l, result) => {
          await retryWith(resume, result);

          expect(cardText()).toBe(UNCONFIRMED);
          expect(fixture.nativeElement.textContent).not.toContain(
            'Cannot reach the interview service'
          );
          expect(fixture.nativeElement.textContent).not.toContain(
            'Preparing interview'
          );
          expect(router.navigate).not.toHaveBeenCalled(); // no false Results navigation
        }
      );
    });

    it('screen readers get it through the card’s existing status semantics — one message, one live region', async () => {
      await retryWith(expired, server500);

      expect(card()?.getAttribute('role')).toBe('status');
      expect(card()?.getAttribute('aria-live')).toBe('polite');
      const messages =
        card()?.querySelectorAll('.interview-unavailable__text') ?? [];
      expect(messages.length).toBe(1); // never both messages at once
      expect(card()?.contains(messages[0])).toBe(true);
    });

    it('is also what the FIRST paint shows when the guard let the component through unconfirmed', async () => {
      TestBed.inject(InterviewSessionReferenceStorage).write('is_1', TOKEN, 0);
      api.resumeSession.mockReturnValue(expired());
      backend = TestBed.inject(BackendInterviewSessionService);
      await backend.resumeFromStoredReference();
      backend.markResumeUnresolved(); // what BackendInterviewResultService.confirmFinished does

      fixture = TestBed.createComponent(InterviewSessionComponent);
      rendered = true;
      component = fixture.componentInstance;
      fixture.detectChanges();

      expect(cardText()).toBe(UNCONFIRMED);
    });

    it('the Try Again button is wired to exactly one retry per click', async () => {
      await retryWith(expired, server500);
      // Spied rather than executed: a click runs inside Angular's zone, where a
      // mocked throw-on-subscribe would be reported as an unhandled exception by
      // the test environment alone. The attempts themselves are exercised below.
      const retry = jest.spyOn(component, 'retryResume').mockResolvedValue();

      tryAgain().click();
      expect(retry).toHaveBeenCalledTimes(1);
      tryAgain().click();
      expect(retry).toHaveBeenCalledTimes(2);
    });

    it('Retry stays available and BOUNDED: one attempt is exactly one resume + one confirmation, and nothing repeats on its own', async () => {
      await retryWith(expired, server500);
      const resumeBefore = api.resumeSession.mock.calls.length;
      const resultBefore = api.getResult.mock.calls.length;
      expect(tryAgain().textContent?.trim()).toBe('Try Again');
      expect(tryAgain().disabled).toBe(false);

      // Nothing polls: idle time adds no requests.
      await new Promise<void>((resolve) => setTimeout(resolve, 50));
      expect(api.resumeSession.mock.calls.length).toBe(resumeBefore);
      expect(api.getResult.mock.calls.length).toBe(resultBefore);

      // Each click is exactly one attempt, and the card comes back each time.
      for (let click = 1; click <= 3; click++) {
        await component.retryResume();
        await settle();
        expect(api.resumeSession.mock.calls.length).toBe(resumeBefore + click);
        expect(api.getResult.mock.calls.length).toBe(resultBefore + click);
        expect(cardText()).toBe(UNCONFIRMED);
        expect(tryAgain().disabled).toBe(false);
      }
      expect(router.navigate).not.toHaveBeenCalled();
      expect(
        TestBed.inject(InterviewSessionReferenceStorage).read()?.sessionId
      ).toBe('is_1'); // credentials kept
    });

    describe('a genuine connectivity failure keeps its own wording', () => {
      it.each([
        ['a network failure on the resume', unreachable],
        ['a 500 on the resume', server500]
      ])('%s', async (_l, resume) => {
        await retryWith(resume);

        expect(cardText()).toBe(NETWORK);
        expect(cardText()).not.toBe(UNCONFIRMED);
        expect(api.getResult).not.toHaveBeenCalled(); // nothing finished was claimed, nothing to confirm
        expect(router.navigate).not.toHaveBeenCalled();
      });

      it('the wording follows the LATEST failure in both directions — no stale message', async () => {
        await retryWith(expired, server500);
        expect(cardText()).toBe(UNCONFIRMED);

        api.resumeSession.mockReturnValue(unreachable());
        await component.retryResume();
        await settle();
        expect(cardText()).toBe(NETWORK);

        api.resumeSession.mockReturnValue(conflict());
        api.getResult.mockReturnValue(server500());
        await component.retryResume();
        await settle();
        expect(cardText()).toBe(UNCONFIRMED);
      });
    });

    describe('credential / session failures keep their safe redirect', () => {
      it('a resume 401 goes to the builder, never probes the result, and never shows the unconfirmed wording', async () => {
        await retryWith(unauthorized);

        expect(router.navigate).toHaveBeenCalledTimes(1);
        expect(router.navigate).toHaveBeenCalledWith(['/interview']);
        expect(api.getResult).not.toHaveBeenCalled();
        expect(fixture.nativeElement.textContent).not.toContain(UNCONFIRMED);
      });

      it.each([
        ['401 (invalid token)', unauthorized],
        ['404 (unknown session)', notFound]
      ])(
        'confirming with the result and getting a %s goes to the builder, not Results',
        async (_l, result) => {
          await retryWith(expired, result);

          expect(router.navigate).toHaveBeenCalledTimes(1);
          expect(router.navigate).toHaveBeenCalledWith(['/interview']);
          expect(fixture.nativeElement.textContent).not.toContain(UNCONFIRMED);
          expect(
            TestBed.inject(InterviewSessionReferenceStorage).read()
          ).toBeNull(); // dead credential cleared, as before
        }
      );
    });

    it.each([
      ['submitted (CONFLICT)', conflict],
      ['expired and never finalized (SESSION_EXPIRED)', expired]
    ])(
      'a CONFIRMED %s navigates to Results once and never shows the error',
      async (_l, resume) => {
        await retryWith(resume, () => of(finished()));

        expect(router.navigate).toHaveBeenCalledTimes(1);
        expect(router.navigate).toHaveBeenCalledWith([
          '/interview/results',
          'is_1'
        ]);
        expect(card()).toBeNull();
        expect(fixture.nativeElement.textContent).not.toContain(UNCONFIRMED);
        expect(fixture.nativeElement.textContent).not.toContain(
          'Cannot reach the interview service'
        );
      }
    );

    it('an ACTIVE resume renders the assessment and never shows either message', async () => {
      await retryWith(() => of(session()));

      expect(backend.status()).toBe('active');
      expect(card()).toBeNull();
      expect(
        fixture.nativeElement.querySelector('.interview-question')?.textContent
      ).toContain('Which answer is correct?');
      expect(fixture.nativeElement.textContent).not.toContain(UNCONFIRMED);
      expect(fixture.nativeElement.textContent).not.toContain(
        'Cannot reach the interview service'
      );
      expect(api.getResult).not.toHaveBeenCalled();
      expect(router.navigate).not.toHaveBeenCalled();
    });
  });
});

describe('timer lifecycle during Submit Assessment', () => {
  const running = (): boolean =>
    (
      TestBed.inject(BackendInterviewTimerService) as unknown as {
        intervalId: unknown;
      }
    ).intervalId !== null;
  const OUTAGE = () =>
    throwError(() => new InterviewApiError('BACKEND_UNAVAILABLE', 0));

  it('keeps running while the Submit Assessment dialog is open and after Continue Assessment', () => {
    render();
    expect(running()).toBe(true);
    component.onShowResults();
    expect(component.submitDialogData()).not.toBeNull();
    expect(running()).toBe(true);
    component.onSubmitDialogClosed(false); // Continue Assessment
    expect(component.submitDialogData()).toBeNull();
    expect(running()).toBe(true);
    expect(api.submitSession).not.toHaveBeenCalled();
  });

  it('keeps running while the backend submission is PENDING, and stops only when it succeeds, BEFORE navigating', async () => {
    render();
    const gate = new Subject<unknown>();
    api.submitSession.mockReturnValue(gate);
    const stopSpy = jest.spyOn(
      TestBed.inject(BackendInterviewTimerService),
      'stop'
    );
    let runningAtNavigation: boolean | null = null;
    (router.navigate as jest.Mock).mockImplementation(() => {
      runningAtNavigation = running();
      return Promise.resolve(true);
    });

    component.onShowResults();
    component.onSubmitDialogClosed(true); // Submit Assessment
    await settleMicrotasks();
    expect(api.submitSession).toHaveBeenCalledTimes(1);
    expect(running()).toBe(true); // pending
    expect(stopSpy).not.toHaveBeenCalled();

    gate.next({ sessionId: 'is_1' });
    gate.complete();
    await settleMicrotasks();
    await settleMicrotasks();
    expect(stopSpy).toHaveBeenCalledTimes(1);
    expect(runningAtNavigation).toBe(false); // already stopped when navigation began
    expect(running()).toBe(false);
    expect(router.navigate).toHaveBeenCalledWith([
      '/interview/results',
      'is_1'
    ]);
  });

  it('a FAILED submission leaves the timer running so the user can retry, and a retry that succeeds stops it', async () => {
    render();
    api.submitSession.mockReturnValue(OUTAGE());
    await invokeSubmit();
    expect(component.submitError()).toBeTruthy();
    expect(running()).toBe(true);

    api.submitSession.mockReturnValue(of({ sessionId: 'is_1' }));
    await component.retrySubmit();
    expect(running()).toBe(false);
    expect(api.submitSession).toHaveBeenCalledTimes(2);
    expect(router.navigate).toHaveBeenCalledWith([
      '/interview/results',
      'is_1'
    ]);
  });

  it('EXPIRY while the dialog is open closes it and submits exactly once', async () => {
    render();
    api.submitSession.mockReturnValue(of({ sessionId: 'is_1' }));
    component.onShowResults();
    expect(component.submitDialogData()).not.toBeNull();

    TestBed.inject(BackendInterviewTimerService).syncFromServer(0, 900);
    await settleMicrotasks();
    await settleMicrotasks();
    expect(component.submitDialogData()).toBeNull();
    expect(api.submitSession).toHaveBeenCalledTimes(1);
    expect(running()).toBe(false);
  });

  it('manual and automatic submission cannot conflict: expiry while a manual submit is pending adds no second request, and the late "Submit" report is ignored', async () => {
    render();
    const gate = new Subject<unknown>();
    api.submitSession.mockReturnValue(gate);
    component.onShowResults();
    component.onSubmitDialogClosed(true);
    await settleMicrotasks();

    TestBed.inject(BackendInterviewTimerService).syncFromServer(0, 900); // the deadline passes mid-request
    await settleMicrotasks();
    component.onSubmitDialogClosed(true); // a stale confirm must not start another
    await settleMicrotasks();
    expect(api.submitSession).toHaveBeenCalledTimes(1);

    gate.next({ sessionId: 'is_1' });
    gate.complete();
    await settleMicrotasks();
    await settleMicrotasks();
    expect(api.submitSession).toHaveBeenCalledTimes(1);
    expect(router.navigate).toHaveBeenCalledTimes(1);
  });

  it('never restarts the timer after a successful submission', async () => {
    render();
    api.submitSession.mockReturnValue(of({ sessionId: 'is_1' }));
    const syncSpy = jest.spyOn(
      TestBed.inject(BackendInterviewTimerService),
      'syncFromServer'
    );
    await invokeSubmit();
    fixture.detectChanges();
    await settleMicrotasks();
    expect(syncSpy).not.toHaveBeenCalled();
    expect(running()).toBe(false);
  });

  it('cleans the interval up when the page is destroyed', () => {
    render();
    expect(running()).toBe(true);
    fixture.destroy();
    expect(running()).toBe(false);
  });

describe('Keyboard Shortcuts dialog: how the session page opens it (Narrator)', () => {
  it('asks the CDK to focus the dialog heading, names the dialog by it only (no aria-describedby), and restores focus to the toolbar button on close', () => {
    render();
    const afterClosed = new Subject<void>();
    const open = jest
      .spyOn(TestBed.inject(MatDialog), 'open')
      .mockReturnValue({
        afterClosed: () => afterClosed.asObservable()
      } as never);

    component.openKeyboardShortcuts();

    expect(open).toHaveBeenCalledTimes(1);
    const config = open.mock.calls[0]![1]!;
    expect(config.panelClass).toBe('keyboard-shortcuts-dialog');
    expect(config.autoFocus).toBe('first-heading');
    expect(config.ariaLabelledBy).toBe('ksd-title');
    expect(config.ariaDescribedBy).toBeUndefined();
    expect(config.ariaModal).toBe(true);
    expect(config.restoreFocus).toBe(true);
    expect(config.data).toEqual({ mode: 'interview' });

    const button = (fixture.nativeElement as HTMLElement).querySelector(
      'button.keyboard-shortcuts-btn'
    ) as HTMLElement;
    expect(button).not.toBeNull();
    const other = document.createElement('button');
    document.body.appendChild(other);
    other.focus();
    afterClosed.next();
    expect(document.activeElement).toBe(button);
    other.remove();
    open.mockRestore();
  });
});

describe('Assessment focus lost dialog: how the session page opens it (Narrator)', () => {
  it('asks the CDK to focus the dialog heading, keeps its panel, width and focus restoration, and acknowledges the warning when it closes', () => {
    render();
    const afterClosed = new Subject<void>();
    const open = jest
      .spyOn(TestBed.inject(MatDialog), 'open')
      .mockReturnValue({ afterClosed: () => afterClosed.asObservable() } as never);

    (component as unknown as { openIntegrityWarning(): void }).openIntegrityWarning();

    expect(open).toHaveBeenCalledTimes(1);
    const config = open.mock.calls[0]![1]!;
    expect(config.autoFocus).toBe('first-heading');
    expect(config.restoreFocus).toBe(true);
    expect(config.panelClass).toBe('themed-confirm-dialog');
    expect(config.width).toBe('360px');
    expect(config.ariaDescribedBy).toBeUndefined();

    // a second request while it is open does not open another one
    (component as unknown as { openIntegrityWarning(): void }).openIntegrityWarning();
    expect(open).toHaveBeenCalledTimes(1);
    afterClosed.next();
    open.mockRestore();
  });
});
});
