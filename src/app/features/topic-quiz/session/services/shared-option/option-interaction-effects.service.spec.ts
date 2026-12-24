import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';

import { QuestionVerdictService } from '@features/topic-quiz/session/services/verdict/question-verdict.service';

import { OptionInteractionEffectsService } from './option-interaction-effects.service';

/**
 * The deferred scrub on a question change must NOT clear the selection of a
 * question the server has already judged. Scrubbing a wrong-answered question
 * on a revisit cleared its restored selection for a moment: the component then
 * published that empty selection, and the restore published the real one, so
 * each revisit sent two redundant checks, replayed the cue and briefly
 * disabled Next. Unjudged questions are still scrubbed clean.
 */
describe('OptionInteractionEffectsService scrub on a question change', () => {
  type Phase = 'idle' | 'checking' | 'incomplete' | 'resolved' | 'expired' | 'error';

  const QUIZ = 'ts';
  const TEXTS = ['Q1 text', 'Q2 text', 'Q3 text'];

  let phases: Map<string, Phase>;
  let service: OptionInteractionEffectsService;

  const binding = (text: string, selected: boolean) => ({
    isSelected: selected,
    option: { text, selected, highlight: selected, showIcon: selected },
    cssClasses: { 'incorrect-option': selected },
    _timerExpiredStamped: true,
    _autoRevealedCorrect: false
  });

  function makeHost(over: { scoredCorrect?: boolean; locked?: boolean } = {}) {
    const bindings = [binding('a', true), binding('b', false)];
    const optionBindings = signal<any[]>(bindings);
    const setSpy = jest.spyOn(optionBindings, 'set');
    const host: any = {
      optionBindings,
      cdRef: { markForCheck: jest.fn() },
      _multiSelectByQuestion: new Map(),
      quizService: {
        quizId: QUIZ,
        getQuestionsInDisplayOrder: () => TEXTS.map((questionText) => ({ questionText }))
      },
      questionResolution: {
        resolveQuestionState: () => ({
          scoredCorrect: !!over.scoredCorrect,
          isCanonMulti: false,
          multiPerfect: false
        })
      },
      selectedOptionService: {
        clickConfirmedDotStatus: new Map(),
        isQuestionLocked: () => !!over.locked
      }
    };
    return { host, bindings, setSpy };
  }

  const scrub = async (host: unknown, index: number): Promise<void> => {
    (service as any).scheduleScrubIfUnresolved(host, index);
    await Promise.resolve(); // the scrub runs in a microtask
  };

  beforeEach(() => {
    phases = new Map();
    TestBed.configureTestingModule({
      providers: [
        {
          provide: QuestionVerdictService,
          useValue: {
            verdictFor: (quizId: string, text: string) => ({
              phase: phases.get(`${quizId}::${text}`) ?? 'idle'
            })
          }
        }
      ]
    });
    service = TestBed.inject(OptionInteractionEffectsService);
  });

  it('a question the server judged WRONG keeps its restored selection (no scrub)', async () => {
    phases.set(`${QUIZ}::Q2 text`, 'resolved');
    const { host, bindings, setSpy } = makeHost({ scoredCorrect: false });

    await scrub(host, 1);

    expect(setSpy).not.toHaveBeenCalled();
    expect(bindings[0].isSelected).toBe(true);
    expect(bindings[0].option.selected).toBe(true);
    expect(host.cdRef.markForCheck).not.toHaveBeenCalled();
  });

  it('a question scored correct is still left alone', async () => {
    const { host, setSpy } = makeHost({ scoredCorrect: true });

    await scrub(host, 0);

    expect(setSpy).not.toHaveBeenCalled();
  });

  it('a locked question is still left alone', async () => {
    const { host, setSpy } = makeHost({ locked: true });

    await scrub(host, 0);

    expect(setSpy).not.toHaveBeenCalled();
  });

  it('an unanswered question is scrubbed clean (stale highlight cleanup)', async () => {
    const { host, bindings, setSpy } = makeHost();

    await scrub(host, 2);

    expect(setSpy).toHaveBeenCalledTimes(1);
    expect(bindings[0].isSelected).toBe(false);
    expect(bindings[0].option.selected).toBe(false);
    expect(bindings[0].option.highlight).toBe(false);
    expect(bindings[0].option.showIcon).toBe(false);
    expect(bindings[0].cssClasses['incorrect-option']).toBeUndefined();
    expect(bindings[0]._timerExpiredStamped).toBeUndefined();
  });

  it('a PARTLY answered question (incomplete) is still scrubbed, so its restore stays authoritative', async () => {
    phases.set(`${QUIZ}::Q2 text`, 'incomplete');
    const { host, setSpy } = makeHost();

    await scrub(host, 1);

    expect(setSpy).toHaveBeenCalledTimes(1);
  });

  it('a verdict of ANOTHER question or quiz never protects this one (ownership)', async () => {
    phases.set(`${QUIZ}::Q1 text`, 'resolved');
    phases.set('other-quiz::Q2 text', 'resolved');
    const { host, setSpy } = makeHost();

    await scrub(host, 1); // Q2 itself has no verdict

    expect(setSpy).toHaveBeenCalledTimes(1);
  });

  it('with no quiz id or unknown question there is no verdict to trust, so it scrubs', async () => {
    phases.set(`${QUIZ}::Q2 text`, 'resolved');
    const noQuiz = makeHost();
    noQuiz.host.quizService.quizId = '';
    const noQuestion = makeHost();

    await scrub(noQuiz.host, 1);
    await scrub(noQuestion.host, 9);

    expect(noQuiz.setSpy).toHaveBeenCalledTimes(1);
    expect(noQuestion.setSpy).toHaveBeenCalledTimes(1);
  });

  describe('a timed-out question', () => {
    it('keeps its existing path: an expired verdict alone does not change the gate', async () => {
      phases.set(`${QUIZ}::Q2 text`, 'expired');
      const { host, setSpy } = makeHost();

      await scrub(host, 1);

      expect(setSpy).toHaveBeenCalledTimes(1);
    });

    it('the immediate reset still strips the timer-expiry stamps and reveal flags', () => {
      const { host, bindings } = makeHost();
      bindings[0]._autoRevealedCorrect = true as never;
      host.timerExpiredForQuestion = { set: jest.fn() };
      host.selectedOptionMap = new Map();
      host.perQuestionHistory = new Set();
      host.announcedFeedback = { set: jest.fn() };
      host.form = { get: () => null };

      try {
        (service as any).resetBindingsAndState(host, 1);
      } catch {
        /* the rest of the reset needs more of the host than this test builds */
      }

      expect(bindings[0]._timerExpiredStamped).toBeUndefined();
      expect(bindings[0]._autoRevealedCorrect).toBeUndefined();
      expect(host.timerExpiredForQuestion.set).toHaveBeenCalledWith(false);
    });
  });
});
