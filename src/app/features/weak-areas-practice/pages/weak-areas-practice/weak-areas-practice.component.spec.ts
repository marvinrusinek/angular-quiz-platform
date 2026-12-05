import { readFileSync } from 'fs';
import { join } from 'path';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { ApplicationRef, computed, signal } from '@angular/core';

import { WeakAreasPracticeComponent } from './weak-areas-practice.component';
import { PracticeSessionService } from '@features/weak-areas-practice/services/practice-session.service';
import { PracticeVerdictService } from '@features/weak-areas-practice/services/practice-verdict.service';
import { QuestionType, QuizQuestion } from '@shared/models';
import {
  canAdvanceFromQuestion,
  isQuestionResolved
} from '@shared/utils/practice-scoring';
import { setQuizDataCache } from '@shared/quiz-data-cache';

const SINGLE: QuizQuestion = {
  questionText: 'Single?',
  // DECLARED type — the gate no longer counts correct options to infer it.
  type: QuestionType.SingleAnswer,
  explanation: 'SINGLE-FET',
  sourceQuizId: 'rxjs',
  options: [
    { optionId: 1, text: 'Wrong', correct: false },
    { optionId: 2, text: 'Right', correct: true }
  ]
} as QuizQuestion;

const MULTI: QuizQuestion = {
  questionText: 'Pick two',
  type: QuestionType.MultipleAnswer,
  explanation: 'MULTI-FET',
  sourceQuizId: 'rxjs',
  options: [
    { optionId: 1, text: 'A', correct: true },
    { optionId: 2, text: 'B', correct: false },
    { optionId: 3, text: 'C', correct: true }
  ]
} as QuizQuestion;

/**
 * A signal-backed stand-in that reuses the SAME pure gate the real service uses,
 * so these DOM assertions pin the real rule rather than a test-only copy.
 */
function makeSessionStub(questions: QuizQuestion[]) {
  const currentIndex = signal(0);
  const answersByIndex = signal<Record<number, number[]>>({});
  const submitted = signal(false);
  /** Simulates POST /check failing or still pending: no verdict arrives, so nothing can resolve. */
  const verdictFails = signal(false);

  const currentQuestion = computed(() => questions[currentIndex()] ?? null);
  const currentSelection = computed<number[]>(
    () => answersByIndex()[currentIndex()] ?? []
  );

  /**
   * Stands in for the AUTHORIZED verdict the real session reads from
   * PracticeVerdictService. It reproduces the backend's rule from the fixture's
   * own flags so these DOM assertions still pin real gating behaviour — the
   * production path has no such computation, which is the point of S6.
   */
  const authorizedResolved = (q: QuizQuestion): boolean => {
    if (verdictFails()) return false;
    const selected = currentSelection();
    if (selected.length === 0) return false;
    const correct = (q.options ?? [])
      .filter((o) => (o as { correct?: boolean }).correct === true)
      .map((o) => o.optionId as number);
    if (q.type === QuestionType.MultipleAnswer) {
      return correct.every((id) => selected.includes(id));
    }
    return selected.length === 1 && correct.includes(selected[0]);
  };

  const canAdvance = computed(() =>
    canAdvanceFromQuestion(
      currentQuestion(),
      currentSelection(),
      authorizedResolved
    )
  );
  const isLastQuestion = computed(
    () => currentIndex() === questions.length - 1
  );

  return {
    total: computed(() => questions.length),
    currentIndex,
    currentQuestion,
    answersByIndex,
    answeredCount: computed(
      () => Object.values(answersByIndex()).filter((a) => a.length > 0).length
    ),
    allAnswered: computed(() => false),
    canGoPrevious: computed(() => currentIndex() > 0),
    canAdvance,
    isLastQuestion,
    canGoNext: computed(() => canAdvance() && !isLastQuestion()),
    canSubmit: computed(() => isLastQuestion() && canAdvance()),
    isCurrentAnswered: computed(() => currentSelection().length > 0),
    // Declared-type driven, exactly as the real session computes it.
    isCurrentMultiAnswer: computed(
      () => currentQuestion()?.type === QuestionType.MultipleAnswer
    ),
    isCurrentResolved: computed(() =>
      isQuestionResolved(
        currentQuestion(),
        currentSelection(),
        authorizedResolved
      )
    ),
    currentSelection,
    submitted,
    verdictFails,
    select: (index: number, ids: number[]) =>
      answersByIndex.update((m) => ({ ...m, [index]: [...ids] })),
    next: () => {
      if (canAdvance() && !isLastQuestion()) currentIndex.update((i) => i + 1);
    },
    previous: () => {
      if (currentIndex() > 0) currentIndex.update((i) => i - 1);
    },
    submit: () => submitted.set(true),
    clear: jest.fn()
  };
}

type SessionStub = ReturnType<typeof makeSessionStub>;

async function mount(
  questions: QuizQuestion[],
  navigationTrigger?: 'popstate'
): Promise<{
  fixture: ComponentFixture<WeakAreasPracticeComponent>;
  session: SessionStub;
}> {
  const session = makeSessionStub(questions);

  /**
   * Stands in for PracticeVerdictService, i.e. for what `POST /check` returned.
   *
   * It derives its answers from the fixture's own flags so these DOM assertions
   * keep pinning real behaviour — but note what that proves: the COMPONENT now
   * paints and reveals purely from this, never from `option.correct`. Feeding it
   * nothing would leave every option unpainted, which is exactly the
   * no-local-fallback guarantee.
   */
  const verdictStub = {
    verdicts: signal(new Map()),
    verdictFor: (_quizId: string, questionText: string) => {
      const q = questions.find((x) => x.questionText === questionText);
      const selected = session.currentSelection();
      const correctTexts = (q?.options ?? [])
        .filter((o) => (o as { correct?: boolean }).correct === true)
        .map((o) => o.text ?? '');
      const resolved = q ? session.isCurrentResolved() : false;
      const selectedVerdicts = new Map<string, boolean>();
      for (const option of q?.options ?? []) {
        if (option.optionId != null && selected.includes(option.optionId)) {
          selectedVerdicts.set(
            (option.text ?? '')
              .normalize('NFC')
              .trim()
              .replace(/\s+/g, ' ')
              .toLowerCase(),
            (option as { correct?: boolean }).correct === true
          );
        }
      }
      return {
        resolved,
        terminal: resolved || selected.length > 0,
        selectedVerdicts,
        correctTexts: resolved ? correctTexts : [],
        remainingCorrectCount: null,
        explanation: resolved ? (q?.explanation ?? '') : '',
        errored: false
      };
    },
    isResolved: () => session.isCurrentResolved(),
    check: () => ({ subscribe: () => ({ unsubscribe: () => undefined }) }),
    clear: jest.fn()
  };

  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    imports: [WeakAreasPracticeComponent],
    providers: [
      provideRouter([]),
      { provide: PracticeSessionService, useValue: session },
      { provide: PracticeVerdictService, useValue: verdictStub }
    ]
  });
  // A Back/Forward arrival, set BEFORE the component is created (the entry scroll reads the navigation trigger in its constructor).
  if (navigationTrigger)
    jest
      .spyOn(TestBed.inject(Router), 'currentNavigation')
      .mockReturnValue({ trigger: navigationTrigger } as never);
  const fixture = TestBed.createComponent(WeakAreasPracticeComponent);
  fixture.detectChanges();
  TestBed.inject(ApplicationRef).tick();
  return { fixture, session };
}

function nextButton(
  fixture: ComponentFixture<WeakAreasPracticeComponent>
): HTMLButtonElement {
  const buttons = [
    ...fixture.nativeElement.querySelectorAll('.wap__nav button')
  ] as HTMLButtonElement[];
  return buttons[buttons.length - 1];
}

function explanationText(
  fixture: ComponentFixture<WeakAreasPracticeComponent>
): string {
  return (
    fixture.nativeElement
      .querySelector('.wap__explanation')
      ?.textContent?.trim() ?? ''
  );
}

function pressArrowRight(): void {
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
}

describe('WeakAreasPracticeComponent — Next gating', () => {
  beforeEach(() => {
    sessionStorage.clear();
    setQuizDataCache([], []);
  });

  it('disables Next while the question is unanswered', async () => {
    const { fixture } = await mount([SINGLE, MULTI]);
    expect(nextButton(fixture).disabled).toBe(true);
  });

  it('SINGLE: a WRONG selection ENABLES Next (verified topic-quiz behaviour)', async () => {
    const { fixture, session } = await mount([SINGLE, MULTI]);
    session.select(0, [1]);
    fixture.detectChanges();
    expect(nextButton(fixture).disabled).toBe(false);
  });

  it('MULTI: a PARTIAL selection leaves Next disabled', async () => {
    const { fixture, session } = await mount([MULTI, SINGLE]);
    session.select(0, [1]);
    fixture.detectChanges();
    expect(nextButton(fixture).disabled).toBe(true);
  });

  it('MULTI: the COMPLETE correct set enables Next', async () => {
    const { fixture, session } = await mount([MULTI, SINGLE]);
    session.select(0, [1, 3]);
    fixture.detectChanges();
    expect(nextButton(fixture).disabled).toBe(false);
  });

  it('shows Finish Practice instead of Next on the LAST question', async () => {
    const { fixture, session } = await mount([SINGLE, MULTI]);
    session.select(0, [2]);
    fixture.detectChanges();
    nextButton(fixture).click();
    fixture.detectChanges();

    expect(nextButton(fixture).textContent).toContain('Finish Practice');
    expect(nextButton(fixture).disabled).toBe(true); // multi still unanswered

    session.select(1, [1, 3]);
    fixture.detectChanges();
    expect(nextButton(fixture).disabled).toBe(false);
  });
});

describe('WeakAreasPracticeComponent — right-arrow obeys the SAME gate as Next', () => {
  beforeEach(() => {
    sessionStorage.clear();
    setQuizDataCache([], []);
  });

  it('ArrowRight does nothing while Next is disabled (partial multi-answer)', async () => {
    const { fixture, session } = await mount([MULTI, SINGLE]);
    session.select(0, [1]);
    fixture.detectChanges();

    expect(nextButton(fixture).disabled).toBe(true);
    pressArrowRight();
    fixture.detectChanges();
    expect(session.currentIndex()).toBe(0); // keyboard cannot bypass the gate
  });

  it('ArrowRight advances exactly when Next is enabled', async () => {
    const { fixture, session } = await mount([MULTI, SINGLE]);
    session.select(0, [1, 3]);
    fixture.detectChanges();

    expect(nextButton(fixture).disabled).toBe(false);
    pressArrowRight();
    fixture.detectChanges();
    expect(session.currentIndex()).toBe(1);
  });

  it('ArrowRight advances after a WRONG single answer, matching the enabled Next', async () => {
    const { fixture, session } = await mount([SINGLE, MULTI]);
    session.select(0, [1]);
    fixture.detectChanges();
    pressArrowRight();
    fixture.detectChanges();
    expect(session.currentIndex()).toBe(1);
  });

  it('ArrowLeft goes back and is never gated', async () => {
    const { fixture, session } = await mount([SINGLE, MULTI]);
    session.select(0, [2]);
    fixture.detectChanges();
    pressArrowRight();
    fixture.detectChanges();

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
    fixture.detectChanges();
    expect(session.currentIndex()).toBe(0);
  });
});

describe('WeakAreasPracticeComponent — FET reveal', () => {
  beforeEach(() => {
    sessionStorage.clear();
    setQuizDataCache([], []);
  });

  it('hides the FET while unanswered', async () => {
    const { fixture } = await mount([SINGLE]);
    expect(explanationText(fixture)).toBe('');
  });

  it('SINGLE: a WRONG selection does NOT reveal the FET', async () => {
    const { fixture, session } = await mount([SINGLE]);
    session.select(0, [1]);
    fixture.detectChanges();
    expect(explanationText(fixture)).toBe('');
  });

  it('SINGLE: the correct selection reveals the FET', async () => {
    const { fixture, session } = await mount([SINGLE]);
    session.select(0, [2]);
    fixture.detectChanges();
    expect(explanationText(fixture)).toBe('SINGLE-FET');
  });

  it('a lowercase-opening explanation is shown with a capital first letter and the rest unchanged', async () => {
    const lower = {
      ...SINGLE,
      explanation:
        'the async pipe subscribes for you; RxJS and `code` stay as written.'
    };
    const { fixture, session } = await mount([lower]);
    session.select(0, [2]);
    fixture.detectChanges();
    expect(explanationText(fixture)).toBe(
      'The async pipe subscribes for you; RxJS and `code` stay as written.'
    );
  });

  it('an already-capitalized explanation is shown unchanged', async () => {
    const upper = {
      ...SINGLE,
      explanation: 'Dependency injection supplies the instance.'
    };
    const { fixture, session } = await mount([upper]);
    session.select(0, [2]);
    fixture.detectChanges();
    expect(explanationText(fixture)).toBe(
      'Dependency injection supplies the instance.'
    );
  });

  it('an explanation that opens with a code identifier is not capitalized', async () => {
    const code = {
      ...SINGLE,
      explanation: 'computed() creates a read-only signal.'
    };
    const { fixture, session } = await mount([code]);
    session.select(0, [2]);
    fixture.detectChanges();
    expect(explanationText(fixture)).toBe(
      'computed() creates a read-only signal.'
    );
  });

  it('MULTI: a PARTIAL selection does NOT reveal the FET', async () => {
    const { fixture, session } = await mount([MULTI]);
    session.select(0, [1]);
    fixture.detectChanges();
    expect(explanationText(fixture)).toBe('');
  });

  it('MULTI: the complete correct set reveals the FET', async () => {
    const { fixture, session } = await mount([MULTI]);
    session.select(0, [1, 3]);
    fixture.detectChanges();
    expect(explanationText(fixture)).toBe('MULTI-FET');
  });

  it('re-hides the FET if the answer is changed back to a wrong one', async () => {
    const { fixture, session } = await mount([SINGLE]);
    session.select(0, [2]);
    fixture.detectChanges();
    expect(explanationText(fixture)).toBe('SINGLE-FET');

    session.select(0, [1]);
    fixture.detectChanges();
    expect(explanationText(fixture)).toBe('');
  });
});

describe('WeakAreasPracticeComponent — options stay changeable until resolved', () => {
  beforeEach(() => {
    sessionStorage.clear();
    setQuizDataCache([], []);
  });

  function inputs(
    fixture: ComponentFixture<WeakAreasPracticeComponent>
  ): HTMLInputElement[] {
    return [
      ...fixture.nativeElement.querySelectorAll('.io-input')
    ] as HTMLInputElement[];
  }

  it('leaves options enabled after a WRONG single answer', async () => {
    const { fixture, session } = await mount([SINGLE]);
    session.select(0, [1]);
    fixture.detectChanges();
    expect(inputs(fixture).every((input) => !input.disabled)).toBe(true);
  });

  it('marks the wrong pick incorrect immediately without revealing the answer', async () => {
    const { fixture, session } = await mount([SINGLE]);
    session.select(0, [1]);
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Your answer — incorrect');
    expect(text).not.toContain('Correct answer');
  });

  it('locks options and reveals the answer once resolved', async () => {
    const { fixture, session } = await mount([SINGLE]);
    session.select(0, [2]);
    fixture.detectChanges();

    expect(inputs(fixture).every((input) => input.disabled)).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('Correct answer');
  });

  it('leaves multi-answer options enabled while partial', async () => {
    const { fixture, session } = await mount([MULTI]);
    session.select(0, [1]);
    fixture.detectChanges();
    expect(inputs(fixture).every((input) => !input.disabled)).toBe(true);
  });

  it('MULTI: an interspersed WRONG pick does NOT poison a LATER correct completion (correct -> wrong -> correct) — Topic Quiz DI Q3 preservation case', async () => {
    const { fixture, session } = await mount([MULTI]);

    // Click 1: first correct option (A)
    session.select(0, [1]);
    fixture.detectChanges();
    expect(nextButton(fixture).disabled).toBe(true);
    expect(explanationText(fixture)).toBe('');

    // Click 2: a WRONG option (B), added alongside the still-standing correct pick
    session.select(0, [1, 2]);
    fixture.detectChanges();
    expect(nextButton(fixture).disabled).toBe(true);
    expect(explanationText(fixture)).toBe('');
    expect(fixture.nativeElement.textContent).toContain(
      'Your answer — incorrect'
    );

    // Click 3: the SECOND correct option (C) completes the correct set
    session.select(0, [1, 2, 3]);
    fixture.detectChanges();

    // The earlier wrong pick must not latch onto this later correct completion.
    expect(nextButton(fixture).disabled).toBe(false);
    expect(explanationText(fixture)).toBe('MULTI-FET');
    expect(fixture.nativeElement.textContent).toContain('Correct answer');
  });
});

describe('WeakAreasPracticeComponent — exits', () => {
  beforeEach(() => {
    sessionStorage.clear();
    setQuizDataCache([], []);
  });

  it('Back to Quizzes clears the session and navigates to Quiz Selection', async () => {
    const { fixture, session } = await mount([SINGLE]);
    const router = TestBed.inject(Router);
    const navigate = jest.spyOn(router, 'navigate').mockResolvedValue(true);

    fixture.componentInstance.backToQuizzes();
    expect(session.clear).toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith(['/quiz'], { replaceUrl: true });
  });

  it('Finish Practice submits and navigates to Practice Results', async () => {
    const { fixture, session } = await mount([SINGLE]);
    const router = TestBed.inject(Router);
    const navigate = jest.spyOn(router, 'navigate').mockResolvedValue(true);

    session.select(0, [2]);
    fixture.detectChanges();
    await fixture.componentInstance.submit();

    expect(session.submitted()).toBe(true);
    expect(navigate).toHaveBeenCalledWith(['/practice/results']);
  });

  it('does not submit when the gate is closed', async () => {
    const { fixture, session } = await mount([MULTI]);
    const router = TestBed.inject(Router);
    const navigate = jest.spyOn(router, 'navigate').mockResolvedValue(true);

    session.select(0, [1]); // partial
    fixture.detectChanges();
    await fixture.componentInstance.submit();

    expect(session.submitted()).toBe(false);
    expect(navigate).not.toHaveBeenCalled();
  });
});

describe('WeakAreasPracticeComponent — the Topic is ONE Narrator stop', () => {
  beforeEach(() => {
    sessionStorage.clear();
    setQuizDataCache([], []);
  });

  it('label and name are ONE group with ONE exposed phrase ("Topic: <name>"); the visible copy is hidden from assistive technology', async () => {
    const { fixture } = await mount([SINGLE, MULTI]);
    const topic = fixture.nativeElement.querySelector(
      '.wap__topic'
    ) as HTMLElement;
    expect(topic.getAttribute('role')).toBe('group');

    const visible = topic.querySelector('[data-intro-visible]') as HTMLElement;
    expect(visible.getAttribute('aria-hidden')).toBe('true');
    const name = (
      topic.querySelector('.wap__topic-name') as HTMLElement
    ).textContent!.trim();
    expect(name.length).toBeGreaterThan(0);
    expect(
      (
        topic.querySelector('.wap__topic-label') as HTMLElement
      ).textContent!.trim()
    ).toBe('Topic:');
    // the visible text is exactly what it was: "Topic:" then the name (their spacing is the label's CSS margin, not a space character)
    expect(visible.textContent!.replace(/\s+/g, '')).toBe('Topic:' + name);

    const exposed = [...topic.querySelectorAll('.intro-exposed-text')];
    expect(exposed.map((e) => e.textContent)).toEqual(['Topic: ' + name]);
    expect(exposed[0].getAttribute('exposedtextmode')).toBe('cover');
    expect(exposed[0].hasAttribute('exposedsinglerow')).toBe(true);
  });

  it('adds no Tab stop and no extra ARIA: no tabindex, aria-label, nested roles or live region on the group', async () => {
    const { fixture } = await mount([SINGLE, MULTI]);
    const topic = fixture.nativeElement.querySelector(
      '.wap__topic'
    ) as HTMLElement;
    for (const el of [topic, ...Array.from(topic.querySelectorAll('*'))]) {
      expect(el.hasAttribute('tabindex')).toBe(false);
      expect(el.hasAttribute('aria-live')).toBe(false);
      expect(el.hasAttribute('aria-label')).toBe(false);
    }
    expect(Array.from(topic.querySelectorAll('[role]'))).toHaveLength(0);
    expect(topic.querySelector('a, button, input')).toBeNull();
  });

  it('is rendered once per question and keeps the visible layout classes', async () => {
    const { fixture } = await mount([SINGLE, MULTI]);
    expect(fixture.nativeElement.querySelectorAll('.wap__topic')).toHaveLength(
      1
    );
    expect(
      fixture.nativeElement.querySelector('.wap__topic .wap__topic-label')
    ).not.toBeNull();
    expect(
      fixture.nativeElement.querySelector('.wap__topic .wap__topic-name')
    ).not.toBeNull();
  });
});

describe('WeakAreasPracticeComponent — opens at the top, then focuses the heading without scrolling', () => {
  beforeEach(() => {
    sessionStorage.clear();
    setQuizDataCache([], []);
  });

  it('scrolls to the top after the first render', async () => {
    const scrollTo = jest
      .spyOn(window, 'scrollTo')
      .mockImplementation(() => undefined);
    await mount([SINGLE, MULTI]);
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, left: 0 });
    scrollTo.mockRestore();
  });

  it('a Back/Forward (popstate) return keeps the browser own scroll position', async () => {
    const scrollTo = jest
      .spyOn(window, 'scrollTo')
      .mockImplementation(() => undefined);
    await mount([SINGLE, MULTI], 'popstate');
    expect(scrollTo).not.toHaveBeenCalled();
    scrollTo.mockRestore();
  });

  it('focuses the h1 heading with preventScroll, and only AFTER the entry scroll; no focus call can scroll the page', async () => {
    const order: string[] = [];
    const scrollTo = jest.spyOn(window, 'scrollTo').mockImplementation(() => {
      order.push('scrollTo');
    });
    const focus = jest
      .spyOn(HTMLElement.prototype, 'focus')
      .mockImplementation(function (this: HTMLElement, options?: FocusOptions) {
        order.push(
          'focus:' +
            this.tagName +
            ':' +
            (options?.preventScroll === true ? 'preventScroll' : 'scrolls')
        );
      });
    await mount([SINGLE, MULTI]);
    expect(order).toContain('focus:H1:preventScroll');
    expect(order.some((o) => o.endsWith(':scrolls'))).toBe(false);
    expect(order.indexOf('scrollTo')).toBeGreaterThan(-1);
    expect(order.indexOf('scrollTo')).toBeLessThan(
      order.indexOf('focus:H1:preventScroll')
    );
    scrollTo.mockRestore();
    focus.mockRestore();
  });

  it('still focuses on a Back/Forward return (focus is unaffected; only the scroll is left to the browser)', async () => {
    const focus = jest
      .spyOn(HTMLElement.prototype, 'focus')
      .mockImplementation(() => undefined);
    await mount([SINGLE, MULTI], 'popstate');
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
    focus.mockRestore();
  });
});

describe('WeakAreasPracticeComponent — the question is announced ONCE, with no region landmark', () => {
  beforeEach(() => {
    sessionStorage.clear();
    setQuizDataCache([], []);
  });

  it('the question container is a plain div: no section, no region role, no accessible name of its own', async () => {
    const { fixture } = await mount([SINGLE, MULTI]);
    const root = fixture.nativeElement as HTMLElement;
    const box = root.querySelector('.wap__question-box') as HTMLElement;
    expect(box.tagName).toBe('DIV');
    expect(box.hasAttribute('aria-labelledby')).toBe(false);
    expect(box.hasAttribute('aria-label')).toBe(false);
    expect(box.hasAttribute('role')).toBe(false);
    // no landmark anywhere inside the page body of the practice component
    expect(
      root.querySelector(
        'section, [role="region"], [role="main"], [role="complementary"], [role="navigation"]'
      )
    ).toBeNull();
  });

  it('the question text is read from ONE heading (h2#wap-question) and from nowhere else', async () => {
    const { fixture } = await mount([SINGLE, MULTI]);
    const root = fixture.nativeElement as HTMLElement;
    const heading = root.querySelector('h2#wap-question') as HTMLElement;
    expect(heading).not.toBeNull();
    expect(heading.textContent!.trim()).toBe('Single?');
    // nothing else names itself with the question text (that was the landmark's name)
    const named = Array.from(root.querySelectorAll('[aria-labelledby]')).filter(
      (e) => e.getAttribute('aria-labelledby') === 'wap-question'
    );
    expect(named).toHaveLength(0);
    const holders = Array.from(
      root.querySelectorAll('.wap__question-box *')
    ).filter(
      (e) =>
        e.children.length === 0 && (e.textContent ?? '').trim() === 'Single?'
    );
    expect(holders).toEqual([heading]);
  });

  it('keeps the Topic group, the heading and the named answer group inside the container, in reading order', async () => {
    const { fixture } = await mount([SINGLE, MULTI]);
    const box = fixture.nativeElement.querySelector(
      '.wap__question-box'
    ) as HTMLElement;
    const topic = box.querySelector('.wap__topic') as HTMLElement;
    const heading = box.querySelector('h2#wap-question') as HTMLElement;
    const answers = box.querySelector(
      '[role="group"][aria-label="Answer options"]'
    ) as HTMLElement;
    expect(topic.getAttribute('role')).toBe('group');
    expect(answers).not.toBeNull();
    expect(
      topic.compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(
      heading.compareDocumentPosition(answers) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
  });
});

describe('WeakAreasPracticeComponent — the question code is presented like Interview Mode', () => {
  beforeEach(() => {
    sessionStorage.clear();
    setQuizDataCache([], []);
  });

  const WITH_CODE: QuizQuestion = {
    ...SINGLE,
    questionText: 'What does this log?',
    codeSnippet: {
      code: 'const answer = 42;\nconsole.log(answer);',
      language: 'typescript',
      filename: 'answer.ts'
    }
  } as QuizQuestion;

  it('shows the code between the question heading and the options, with its filename and language', async () => {
    const { fixture } = await mount([WITH_CODE, MULTI]);
    const root = fixture.nativeElement as HTMLElement;
    const heading = root.querySelector('h2#wap-question') as HTMLElement;
    const snippet = root.querySelector('aqp-code-snippet') as HTMLElement;
    const options = root.querySelector('aqp-practice-options') as HTMLElement;
    expect(snippet).not.toBeNull();
    expect(snippet.textContent).toContain('console.log(answer);');
    expect(snippet.textContent).toContain('answer.ts');
    expect(
      heading.compareDocumentPosition(snippet) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(
      snippet.compareDocumentPosition(options) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
  });

  it('shows nothing extra for a question without code', async () => {
    const { fixture } = await mount([SINGLE, MULTI]);
    expect(fixture.nativeElement.querySelector('aqp-code-snippet')).toBeNull();
  });
});

describe('WeakAreasPracticeComponent — focus follows a successful resolution to Next / Finish Practice', () => {
  let focusSpy: jest.SpyInstance;
  let host: HTMLElement | null = null;
  // Every focus() hand-off onto the navigation buttons (Next / Finish Practice / Previous), whichever element instance receives it.
  // (Identified by class, not by position: the buttons are re-created when the question changes, so a destroyed one is no longer inside .wap__nav.)
  const navFocusCount = (): number =>
    focusSpy.mock.instances.filter((i) => {
      const el = i as HTMLElement;
      return (
        el.classList?.contains('wap__btn') &&
        !el.classList.contains('wap__btn--ghost')
      );
    }).length;

  beforeEach(() => {
    sessionStorage.clear();
    setQuizDataCache([], []);
    focusSpy = jest.spyOn(HTMLElement.prototype, 'focus');
  });
  afterEach(() => {
    focusSpy.mockRestore();
    host?.remove();
    host = null;
  });

  /** Mounted IN the document, so real focus (document.activeElement) can be observed. */
  async function mountAttached(questions: QuizQuestion[]) {
    const m = await mount(questions);
    host = m.fixture.nativeElement as HTMLElement;
    document.body.appendChild(host);
    return m;
  }
  const settle = (
    fixture: ComponentFixture<WeakAreasPracticeComponent>
  ): void => {
    for (let i = 0; i < 2; i++) {
      fixture.detectChanges();
      TestBed.inject(ApplicationRef).tick();
    }
  };
  const pick = (
    m: Awaited<ReturnType<typeof mountAttached>>,
    ids: number[]
  ): void => {
    m.session.select(m.session.currentIndex(), ids);
    settle(m.fixture);
  };
  const advance = (
    m: Awaited<ReturnType<typeof mountAttached>>
  ): HTMLButtonElement => nextButton(m.fixture);

  it('SINGLE-answer: focus moves to Next once the correct answer is confirmed (and Next is enabled by then)', async () => {
    const m = await mountAttached([SINGLE, MULTI]);
    expect(document.activeElement).not.toBe(advance(m));
    pick(m, [2]); // the correct option
    expect(advance(m).textContent!.trim()).toBe('Next');
    expect(advance(m).disabled).toBe(false);
    expect(document.activeElement).toBe(advance(m));
  });

  it('SINGLE-answer: an INCORRECT pick never moves focus (Next is enabled, but feedback and the explanation stay reachable)', async () => {
    const m = await mountAttached([SINGLE, MULTI]);
    pick(m, [1]); // the wrong option
    expect(advance(m).disabled).toBe(false);
    expect(navFocusCount()).toBe(0);
    expect(document.activeElement).not.toBe(advance(m));
  });

  it('MULTIPLE-answer: a PARTIAL selection keeps focus where it is; focus moves to Next only when the complete correct set is confirmed', async () => {
    const m = await mountAttached([MULTI, SINGLE]);
    pick(m, [1]); // one of the two correct answers
    expect(m.session.isCurrentResolved()).toBe(false);
    expect(advance(m).disabled).toBe(true);
    expect(navFocusCount()).toBe(0);

    pick(m, [1, 3]); // both correct answers
    expect(m.session.isCurrentResolved()).toBe(true);
    expect(document.activeElement).toBe(advance(m));
  });

  it('MULTIPLE-answer: a wrong pick on its own never moves focus', async () => {
    const m = await mountAttached([MULTI, SINGLE]);
    pick(m, [2]); // the wrong option
    expect(navFocusCount()).toBe(0);
    pick(m, [2, 1]); // still incomplete
    expect(navFocusCount()).toBe(0);
  });

  it('LAST question: focus goes to the existing "Finish Practice" button instead, and nothing is submitted', async () => {
    const m = await mountAttached([SINGLE]);
    pick(m, [2]);
    expect(advance(m).textContent!.trim()).toBe('Finish Practice');
    expect(document.activeElement).toBe(advance(m));
    expect(m.session.submitted()).toBe(false);
  });

  it('BACKEND validation failure: no verdict means no resolution, so focus never moves; when validation later succeeds it does', async () => {
    const m = await mountAttached([SINGLE, MULTI]);
    m.session.verdictFails.set(true);
    pick(m, [2]); // correct, but the server could not confirm it
    expect(m.session.isCurrentResolved()).toBe(false);
    expect(navFocusCount()).toBe(0);

    m.session.verdictFails.set(false); // the check now succeeds
    settle(m.fixture);
    expect(m.session.isCurrentResolved()).toBe(true);
    expect(document.activeElement).toBe(advance(m));
  });

  it('NEVER advances to another question by itself', async () => {
    const m = await mountAttached([SINGLE, MULTI]);
    pick(m, [2]);
    expect(document.activeElement).toBe(advance(m));
    settle(m.fixture);
    expect(m.session.currentIndex()).toBe(0);
  });

  it('moves focus ONCE per resolution: later renders and unrelated state changes never repeat it, and never steal focus back', async () => {
    const m = await mountAttached([SINGLE, MULTI]);
    pick(m, [2]);
    expect(navFocusCount()).toBe(1);

    // the user moves on to something else (the explanation / Back to Quizzes) ...
    const back = host!.querySelector(
      '.wap__actions button'
    ) as HTMLButtonElement;
    back.focus();
    expect(document.activeElement).toBe(back);

    // ... and several unrelated updates happen: same selection written again, extra change detection passes
    pick(m, [2]);
    m.session.answersByIndex.update((a) => ({ ...a }));
    settle(m.fixture);
    settle(m.fixture);
    expect(navFocusCount()).toBe(1);
    expect(document.activeElement).toBe(back);
  });

  it('REVISITING a resolved question never steals focus', async () => {
    const m = await mountAttached([SINGLE, MULTI]);
    pick(m, [2]);
    expect(navFocusCount()).toBe(1);

    advance(m).click(); // the user moves on to question 2
    settle(m.fixture);
    expect(m.session.currentIndex()).toBe(1);

    m.session.previous(); // and back to the (already resolved) question 1
    settle(m.fixture);
    expect(m.session.currentIndex()).toBe(0);
    expect(m.session.isCurrentResolved()).toBe(true);
    expect(navFocusCount()).toBe(1); // no second hand-off
  });

  it('uses the Angular render lifecycle, not a timer', () => {
    const src = readFileSync(
      join(__dirname, 'weak-areas-practice.component.ts'),
      'utf8'
    );
    expect(src).not.toMatch(/setTimeout|setInterval|requestAnimationFrame/);
    expect(src).toContain('afterNextRender(');
  });
});
