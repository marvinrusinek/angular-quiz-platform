import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { of } from 'rxjs';

import { AnswerAnnouncementCoordinatorService } from './answer-announcement-coordinator.service';

import { ExplanationTextService } from '@features/topic-quiz/session/services/explanation/explanation-text.service';
import { FeedbackPolicyService } from '@core/feedback/feedback-policy.service';
import { QuestionVerdictService } from '@features/topic-quiz/session/services/verdict/question-verdict.service';
import { QuizNavigationService } from '@features/topic-quiz/session/flow/quiz-navigation.service';
import { QuizQuestionManagerService } from '@features/topic-quiz/session/flow/quizquestionmgr.service';
import { QuizService } from '@features/topic-quiz/session/data/quiz.service';
import { QuizStateService } from '@features/topic-quiz/session/state/quizstate.service';
import { SelectedOptionService } from '@features/topic-quiz/session/state/selectedoption.service';
import { SelectionMessageService } from '@features/topic-quiz/session/services/selection-message/selection-message.service';
import { TimerService } from '@features/topic-quiz/session/services/timer/timer.service';
import { TopicQuizTypeRegistry } from '@features/topic-quiz/session/services/api/topic-quiz-type-registry.service';
import { QuestionType } from '@shared/models/question-type.enum';

/**
 * Focused coverage for AnswerAnnouncementCoordinatorService — the single
 * root-singleton source of truth for Topic Quiz's persistent announcer (see
 * its own class-level doc comment for why the announcer's STATE lives here
 * rather than on SharedOptionComponent: a viewChild query from QuizComponent
 * can never reach the actual <aqp-shared-option> instance, which lives
 * several component-template boundaries below it).
 *
 * compose-answer-announcement.spec.ts already covers the pure answer-
 * outcome composition rules in isolation; this file exercises the SHARED
 * gatherHeadingInputs() wiring (both announce methods) and the
 * clear-then-100ms-restore write mechanism end to end, through the public
 * API only (compose()/composeQuestionArrivalAnnouncement() are private).
 *
 * Fakes mirror quiz-content.component.spec.ts's own `fakes()` for
 * the identical buildHeadingInputs() dependencies, so "is the explanation
 * due right now" resolves identically here and at the heading — these
 * fakes are not independently invented.
 */
describe('AnswerAnnouncementCoordinatorService', () => {
  const IDX = 0;
  const RESTORE_DELAY_MS = 150; // comfortably above the real 100ms delay

  function configure(
    question: {
      questionText: string;
      type?: QuestionType;
      options: Array<{ correct?: boolean }>;
    },
    overrides: {
      isNavigatingToPrevious?: boolean;
      isTimedOut?: boolean;
      hasInteracted?: boolean;
      correctCountOf?: number | null;
      isMultiAnswer?: boolean | null;
    } = {}
  ) {
    TestBed.configureTestingModule({
      providers: [
        {
          provide: ExplanationTextService,
          useValue: {
            isExplanationTextDisplayed$: of(false),
            formattedExplanationSig: signal(null),
            formattedExplanations: {},
            fetByIndex: new Map<number, string>(),
            timeoutFetByIndex: new Map<number, string>(),
            fetBypassForQuestion: new Map<number, boolean>()
          }
        },
        {
          provide: QuestionVerdictService,
          useValue: { states: signal(new Map()), verdictFor: () => null }
        },
        // bannerCorrectCount reads `correctCountOf`, NOT `correctCount` — the
        // banner is DECLARED metadata (see heading-inputs.ts's own comment),
        // never a tally of the options array.
        {
          provide: TopicQuizTypeRegistry,
          useValue: {
            isMultiAnswer: () => overrides.isMultiAnswer ?? null,
            correctCountOf: () => overrides.correctCountOf ?? null
          }
        },
        {
          provide: QuizNavigationService,
          useValue: {
            isNavigatingToPreviousSig: signal(
              !!overrides.isNavigatingToPrevious
            )
          }
        },
        {
          provide: QuizQuestionManagerService,
          useValue: {
            getNumberOfCorrectAnswersText: (n: number) =>
              `(${n} answers are correct)`
          }
        },
        {
          provide: QuizService,
          useValue: {
            quizId: 'test-quiz',
            currentQuestionIndex: IDX,
            getQuestionsInDisplayOrder: () => [question]
          }
        },
        {
          provide: QuizStateService,
          useValue: {
            lastInteractionTimeSig: signal(0),
            hasUserInteracted: () => !!overrides.hasInteracted,
            wasInteractedThisVisit: () => !!overrides.hasInteracted
          }
        },
        {
          provide: SelectedOptionService,
          useValue: {
            selectedOptionSig: signal(null),
            selectedOptionsMap: new Map()
          }
        },
        {
          provide: TimerService,
          useValue: {
            expiredForQuestionIndexSig: signal(overrides.isTimedOut ? IDX : -1),
            expiredOnArrivalSig: signal(-1)
          }
        },
        {
          provide: FeedbackPolicyService,
          useValue: { feedbackMode: signal('immediate') }
        },
        {
          provide: SelectionMessageService,
          useValue: { getCurrentMessage: () => '' }
        }
      ]
    });
    return TestBed.inject(AnswerAnnouncementCoordinatorService);
  }

  const wait = (ms: number) =>
    new Promise((resolve) => setTimeout(resolve, ms));

  describe('announceTimeoutExplanation', () => {
    const svc = () =>
      configure({
        questionText: 'Which hook runs once?',
        type: QuestionType.SingleAnswer,
        options: [{ correct: true }, {}]
      });

    it('clears immediately, then speaks the explanation as PLAIN text through the persistent announcer', async () => {
      const s = svc();
      s.announceTimeoutExplanation(
        'Option 1 is correct because <strong>ngOnInit</strong> runs once.'
      );
      expect(s.announcedFeedback()).toBe('');
      await wait(RESTORE_DELAY_MS);
      expect(s.announcedFeedback()).toBe(
        'Option 1 is correct because ngOnInit runs once.'
      );
    });

    it('says nothing for an empty explanation (no empty or stale announcement)', async () => {
      const s = svc();
      s.announceTimeoutExplanation('   ');
      await wait(RESTORE_DELAY_MS);
      expect(s.announcedFeedback()).toBe('');
    });

    it('also publishes the same plain text, keyed by question, for the one exposed Narrator text node of the heading', () => {
      const s = svc();
      expect(s.timeoutExplanation()).toBeNull();
      s.announceTimeoutExplanation(
        'Time is up: <strong>ngOnInit</strong> runs once.',
        3
      );
      expect(s.timeoutExplanation()).toEqual({
        index: 3,
        text: 'Time is up: ngOnInit runs once.'
      });
    });

    it('publishes nothing for an empty explanation', () => {
      const s = svc();
      s.announceTimeoutExplanation('  ', 0);
      expect(s.timeoutExplanation()).toBeNull();
    });

    it('announcementSeq counts a DELIVERED announcement: unchanged while the text is still being restored, +1 once it has been set', async () => {
      const s = svc();
      expect(s.announcementSeq()).toBe(0);
      s.announceTimeoutExplanation('Time is up.', 0);
      expect(s.announcementSeq()).toBe(0); // cleared, not yet restored
      await wait(RESTORE_DELAY_MS);
      expect(s.announcementSeq()).toBe(1);
      expect(s.announcedFeedback()).toBe('Time is up.');
    });

    it('announcementSeq does not count a superseded announcement (only the one actually delivered)', async () => {
      const s = svc();
      s.announceTimeoutExplanation('first', 0);
      s.announceTimeoutExplanation('second', 0);
      await wait(RESTORE_DELAY_MS);
      expect(s.announcementSeq()).toBe(1);
      expect(s.announcedFeedback()).toBe('second');
    });

    it('never speaks any option text: the announcement is exactly the explanation', async () => {
      const s = svc();
      s.announceTimeoutExplanation('Time is up. The answer is B.');
      await wait(RESTORE_DELAY_MS);
      expect(s.announcedFeedback()).toBe('Time is up. The answer is B.');
    });
  });

  describe('announceQuestionArrival', () => {
    it("clears immediately, then restores the question's own text after the delay", async () => {
      const svc = configure({
        questionText: 'Which lifecycle hook runs once?',
        type: QuestionType.SingleAnswer,
        options: [{ correct: true }, {}]
      });

      svc.announceQuestionArrival();
      expect(svc.announcedFeedback()).toBe('');

      await wait(RESTORE_DELAY_MS);
      expect(svc.announcedFeedback()).toBe('Which lifecycle hook runs once?');
    });

    it('includes the multi-answer banner, matching what the heading itself would show', async () => {
      const svc = configure(
        {
          questionText: 'Which are structural directives?',
          type: QuestionType.MultipleAnswer,
          options: [{ correct: true }, { correct: true }, {}]
        },
        { isMultiAnswer: true, correctCountOf: 2 }
      );

      svc.announceQuestionArrival();
      await wait(RESTORE_DELAY_MS);

      const result = svc.announcedFeedback();
      expect(result).toContain('Which are structural directives?');
      expect(result).toContain('2 answers are correct');
    });

    it('on a genuine revisit to an answered question, still announces the QUESTION text, never the FET', async () => {
      const svc = configure(
        {
          questionText: 'Which lifecycle hook runs once?',
          type: QuestionType.SingleAnswer,
          options: [{ correct: true }, {}]
        },
        { isNavigatingToPrevious: true, hasInteracted: false }
      );

      svc.announceQuestionArrival();
      await wait(RESTORE_DELAY_MS);

      const result = svc.announcedFeedback();
      expect(result).toBe('Which lifecycle hook runs once?');
      expect(result.toLowerCase()).not.toContain('because');
    });

    it('strips HTML from the question text for the spoken announcement', async () => {
      const svc = configure({
        questionText: 'What does <code>ngOnInit</code> do?',
        type: QuestionType.SingleAnswer,
        options: [{ correct: true }, {}]
      });

      svc.announceQuestionArrival();
      await wait(RESTORE_DELAY_MS);
      expect(svc.announcedFeedback()).toBe('What does ngOnInit do?');
    });

    it('a second call before the first restore fires cancels the first — only the LATEST navigation is ever restored', async () => {
      const svc = configure({
        questionText: 'First question text',
        type: QuestionType.SingleAnswer,
        options: [{ correct: true }, {}]
      });

      svc.announceQuestionArrival();
      // Immediately supersede with a second call before the 100ms restore
      // fires — simulates rapid Next/Next.
      svc.announceQuestionArrival();
      await wait(RESTORE_DELAY_MS);

      // Both calls compose the SAME text here (same fake question), but the
      // generation guard must still have let exactly one restore land, not
      // thrown or left the signal stuck at ''.
      expect(svc.announcedFeedback()).toBe('First question text');
    });
  });

  describe('announceOutcome', () => {
    it('restores the composed feedback text after the delay', async () => {
      const svc = configure({
        questionText: 'Which lifecycle hook runs once?',
        type: QuestionType.SingleAnswer,
        options: [{ correct: true }, {}]
      });

      svc.announceOutcome('Not this one, try again!', false);
      expect(svc.announcedFeedback()).toBe('');
      await wait(RESTORE_DELAY_MS);
      expect(svc.announcedFeedback()).toBe('Not this one, try again!');
    });
  });

  describe('speaking through ariaNotify() when the browser has it', () => {
    type Notifier = { ariaNotify?: (message: string) => void };
    let notify: jest.Mock;
    const question = {
      questionText: 'Which lifecycle hook runs once?',
      type: QuestionType.SingleAnswer,
      options: [{ correct: true }, {}]
    };

    beforeEach(() => {
      notify = jest.fn();
      (document as unknown as Notifier).ariaNotify = notify;
    });
    afterEach(() => {
      delete (document as unknown as Notifier).ariaNotify;
    });

    it('speaks the composed text once through ariaNotify and leaves the live region EMPTY (never both)', async () => {
      const svc = configure(question);

      svc.announceOutcome('Not this one, try again!', false);
      await wait(RESTORE_DELAY_MS);

      expect(notify).toHaveBeenCalledTimes(1);
      expect(notify).toHaveBeenCalledWith('Not this one, try again!');
      expect(svc.announcedFeedback()).toBe(''); // no announcer text: nothing to repeat and no reading stop
    });

    it('needs no restore delay: the text is spoken immediately and counts as delivered', () => {
      const svc = configure(question);
      const before = svc.announcementSeq();

      svc.announceOutcome('Not this one, try again!', false);

      expect(notify).toHaveBeenCalledTimes(1); // synchronously, with no timer
      expect(svc.announcementSeq()).toBe(before + 1);
    });

    it('speaks a live timer expiry and a question arrival the same way', async () => {
      const svc = configure(question);

      svc.announceTimeoutExplanation('<p>Because <code>x</code>.</p>', 0);
      svc.announceQuestionArrival();
      await wait(RESTORE_DELAY_MS);

      expect(notify).toHaveBeenCalledWith('Because x.');
      expect(notify).toHaveBeenCalledWith('Which lifecycle hook runs once?');
      expect(svc.announcedFeedback()).toBe('');
    });

    it('falls back to the clear-then-restore live region where ariaNotify does not exist', async () => {
      delete (document as unknown as Notifier).ariaNotify;
      const svc = configure(question);

      svc.announceOutcome('Not this one, try again!', false);
      expect(svc.announcedFeedback()).toBe('');
      await wait(RESTORE_DELAY_MS);

      expect(notify).not.toHaveBeenCalled();
      expect(svc.announcedFeedback()).toBe('Not this one, try again!');
    });
  });

  describe('cancelPending', () => {
    it('prevents a pending restore from landing after it runs', async () => {
      const svc = configure({
        questionText: 'Some question',
        type: QuestionType.SingleAnswer,
        options: [{ correct: true }, {}]
      });

      svc.announceQuestionArrival();
      svc.cancelPending();
      await wait(RESTORE_DELAY_MS);

      // The cancelled restore never landed — the clear from the original
      // call is the last real write.
      expect(svc.announcedFeedback()).toBe('');
    });
  });
});
