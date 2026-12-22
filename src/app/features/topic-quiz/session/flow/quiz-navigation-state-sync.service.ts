import { Service, inject } from '@angular/core';

import { ExplanationTextService } from '@features/topic-quiz/session/services/explanation/explanation-text.service';
import { OptionLockStateService } from '@features/topic-quiz/session/state/option-lock-state.service';
import { QuestionVerdictService } from '@features/topic-quiz/session/services/verdict/question-verdict.service';
import { QqcQuestionLoaderService } from '@features/topic-quiz/session/services/qqc/qqc-question-loader.service';
import { QuizService } from '@features/topic-quiz/session/data/quiz.service';
import { QuizStateService } from '@features/topic-quiz/session/state/quizstate.service';
import { SelectedOptionService } from '@features/topic-quiz/session/state/selectedoption.service';
import { TimerService } from '@features/topic-quiz/session/services/timer/timer.service';

import {
  SK_CORRECT_ANSWERS_COUNT,
  SK_SAVED_QUESTION_INDEX,
  SK_SELECTED_OPTIONS_MAP,
  SK_USER_ANSWERS
} from '@shared/constants/session-keys';
import { swallow } from '@shared/utils/error-logging';
import { isQuestionScoredAt } from './quiz-navigation.scoring';

/**
 * Keeps the question, selection, explanation and timer state in step with a
 * navigation. QuizNavigationService decides WHEN each step runs; this owns
 * WHAT each step does. It holds no state of its own.
 */
@Service()
export class QuizNavigationStateSyncService {
  private explanationTextService = inject(ExplanationTextService);
  private optionLockState = inject(OptionLockStateService);
  private quizQuestionLoaderService = inject(QqcQuestionLoaderService);
  private quizService = inject(QuizService);
  private questionVerdictService = inject(QuestionVerdictService);
  private quizStateService = inject(QuizStateService);
  private selectedOptionService = inject(SelectedOptionService);
  private timerService = inject(TimerService);

  // Clear stale selections on both source AND destination unless the
  // question is timer-locked (then preserve the timeout-revealed state).
  // Per user requirement: questions should be COMPLETELY CLEAN on
  // revisit, regardless of what was clicked first visit. The old
  // `_multiAnswerPerfect` union was previously used as a "preserve correct
  // state" gate but it was being set by buggy paths even on wrong-only clicks.
  // Snapshot the source (current) question's selected option texts into the
  // display-only revisit store so a later revisit can repaint the first-visit
  // colors. Runs at nav entry, before the index/selection stores change.
  public captureRevisitDisplayForSource(destIndex: number): void {
    try {
      const srcIdx = this.quizService.getCurrentQuestionIndex();
      if (srcIdx < 0 || srcIdx === destIndex) return;

      // Prefer the RELIABLE, auto-reveal-invisible uiSelectedTexts signal (live
      // bindings ∪ prior snapshot, kept current each CD by the shared-option
      // component). getSelectedOptionsForQuestion is flaky for multi-answer and
      // can momentarily return empty, which previously wiped the remembered set
      // and left a revisited question with no colors. Fall back to it only when
      // the signal hasn't been populated yet.
      // Union ALL available sources so the first-visit pick is captured even when
      // the uiSelectedTexts signal reads racy-empty. _selectionHistory is the
      // DETERMINISTIC source: written synchronously on every click and still
      // intact here (cleared only later, in clearStaleNavigationState).
      const texts = new Set<string>();
      const uiTexts =
        this.selectedOptionService.uiSelectedTextsForQuestion(srcIdx);
      if (uiTexts) for (const t of uiTexts) texts.add(t);
      for (const t of this.selectedOptionService.getSelectionHistoryTextsForQuestion(
        srcIdx
      ))
        texts.add(t);
      if (texts.size === 0) {
        const sel =
          this.selectedOptionService.getSelectedOptionsForQuestion(srcIdx) ??
          [];
        for (const s of sel) {
          if (
            s &&
            (s.selected || s.highlight || s.showIcon) &&
            typeof s.text === 'string' &&
            s.text.length > 0
          ) {
            texts.add(s.text);
          }
        }
      }
      this.selectedOptionService.captureRevisitDisplay(srcIdx, [...texts]);
    } catch (err: unknown) {
      swallow('performNavigation revisit-display capture', err);
    }
  }

  /**
   * Whether a question was scored correct, by display index
   * (see isQuestionScoredAt).
   */
  private isQuestionScored(index: number): boolean {
    return isQuestionScoredAt(index, {
      correctness: this.quizService.questionCorrectness,
      isShuffled: () =>
        !!this.quizService.isShuffleEnabled?.() &&
        (this.quizService.shuffledQuestions?.length ?? 0) > 0,
      quizId: () => this.quizService.quizId || '',
      lastQuizId: () => this.readLastQuizId(),
      toOriginalIndex: (quizId, displayIndex) =>
        this.quizService.scoringService?.quizShuffleService?.toOriginalIndex?.(
          quizId,
          displayIndex
        )
    });
  }

  private readLastQuizId(): string {
    try {
      return localStorage.getItem('lastQuizId') || '';
    } catch (err: unknown) {
      swallow('quiz-navigation.service.ts', err);
      return '';
    }
  }

  public clearStaleNavigationState(index: number): void {
    const isResolved = (idx: number) =>
      this.optionLockState.isQuestionLocked(idx);
    const sourceIdx = this.quizService.getCurrentQuestionIndex();

    // Whether a question was actually scored correct (questionCorrectness).
    // In shuffled mode questionCorrectness is keyed by ORIGINAL index (set by
    // scoreDirectly), so map display→original before checking.
    const _isScoredAt = (idx: number): boolean => this.isQuestionScored(idx);

    // Clear stale selections on both source AND destination. Always run the full
    // clear (unlock options, wipe per-question sessionStorage, push the reactive
    // signal) so navigation state stays consistent — skipping it entirely leaves
    // options locked and freezes navigation. But for a question that was actually
    // scored correct, PRESERVE its _selectionHistory (preserveHistory=true) so
    // revisit can re-render its clicked-wrong option red (wasClickedIncorrectOn-
    // Revisit reads that history). Wrong-only questions clear it → clean revisit,
    // keeping the autoreveal "all incorrects selected" bug fixed.
    if (sourceIdx >= 0 && sourceIdx !== index && !isResolved(sourceIdx)) {
      this.selectedOptionService.clearSelectionsForQuestion(
        sourceIdx,
        _isScoredAt(sourceIdx)
      );
    }
    if (!isResolved(index)) {
      this.selectedOptionService.clearSelectionsForQuestion(
        index,
        _isScoredAt(index)
      );
    }

    // Wipe the answer state for the destination unless the question was
    // actually scored correct. For a genuinely perfectly-answered question we
    // WANT the flag preserved so revisit re-renders the green/gray highlight;
    // only buggy stale flags need wiping, and those won't have questionCorrectness.
    // The split states clear on exactly the same boundary as the union.
    const _wipeAt = (i: number) => {
      this.quizService.clearAnswerStateAt(i);
    };
    const _scoredDest = _isScoredAt(index);
    if (!_scoredDest) _wipeAt(index);
    if (sourceIdx >= 0 && sourceIdx !== index && !_isScoredAt(sourceIdx)) {
      _wipeAt(sourceIdx);
    }
  }

  public applyDestinationAnsweredState(index: number): void {
    // ALWAYS defer to `restartForQuestion` — it is the single source of
    // truth for freeze-vs-restart-vs-fresh-start, deciding from its own
    // durable state (a genuine recorded correct-completion time, or the
    // question's signed deadline) rather than from a caller-side guess.
    //
    // This used to branch here on `clickConfirmedDotStatus === 'correct'`,
    // which records whether the OPTION THE USER JUST CLICKED was correct —
    // not whether the question is finished. For a multi-answer question,
    // picking one of several required correct options set that to 'correct'
    // even though the question remained incomplete; if it then expired
    // before the rest were picked, this branch froze it, and
    // `freezeAtRecordedTime` only paints a value when a genuine completion
    // was recorded — which never happened here — so the display simply kept
    // whatever the PREVIOUS question's still-running countdown happened to
    // show, reading as "the timer restarted" on a revisit to an expired
    // question. `restartForQuestion` now makes the same freeze decision
    // itself, from `hasRecordedCorrectCompletion` (a genuine stop-time, only
    // ever recorded once a question is actually, fully finished correctly),
    // and otherwise re-derives real state from the signed deadline
    // (`_deadlineByQuestion`, replayed verbatim by `TopicQuizAttemptService`
    // on every re-activation, never re-issued) via `startTimerUntil` ->
    // `expireImmediately()` for a genuinely expired destination, or starts a
    // real countdown for a genuinely fresh one.
    //
    // `performNavigation` already called `stopTimer`/`resetTimer` for the
    // SOURCE question before this runs, but `resetTimer()` carries its own
    // anti-thrash guard (`sinceStart < timePerQuestion * 1000`) that silently
    // no-ops while the source's timer had only just started, so neither of
    // those calls can be trusted to have cleared the display for the
    // DESTINATION — this call is what actually does.
    this.timerService.restartForQuestion(index);

    // INDEX-MODEL REWRITE (Phase 2): deterministically re-derive the answered
    // state for the destination from the DURABLE per-display-index answered
    // flag (markQuestionAnswered, written by handleOptionClick on completion).
    // This flag survives the selection-store clear above, so it's the
    // authoritative "was this question answered" signal on revisit — replacing
    // the racy re-derivation stream that intermittently left Next disabled.
    // Only ENABLE (never disable) so a genuinely-unanswered destination is
    // unaffected.
    if (this.quizStateService.isQuestionAnswered(index)) {
      this.quizStateService.setAnswered(true);
      this.selectedOptionService.setAnswered(true, true);
    }
  }

  public resetExplanationAndState(): void {
    // Immediately reset explanation-related state to avoid stale data
    this.explanationTextService.resetExplanationState();
    this.quizStateService.setDisplayState({
      mode: 'question',
      answered: false
    });

    // Clear the old Q&A state before starting navigation
    this.quizQuestionLoaderService.clearQA();
  }

  // Shut down explanation display state and reset to question mode immediately.
  public resetExplanationDisplayState(): void {
    this.explanationTextService.setShouldDisplayExplanation(false, {
      force: true
    });
    this.explanationTextService.setIsExplanationTextDisplayed(false);
    this.explanationTextService.closeAllGates();

    // Drop any lingering question text
    try {
      this.quizQuestionLoaderService?.questionToDisplaySig?.set('');
    } catch (err: unknown) {
      swallow('quiz-navigation.service.ts', err);
    }

    // Reset to question mode so next frame starts clean
    this.quizStateService.setDisplayState({
      mode: 'question',
      answered: false
    });
    this.quizStateService.setExplanationReady(false);
  }

  /**
   * A fresh attempt at the first question must never reuse stale same-tab
   * score, selection, completion or verdict state.
   */
  public startFreshAttempt(quizId: string): void {
    this.quizService.resetScore();
    this.quizService.questionCorrectness.clear();
    this.quizService.selectedOptionsMap.clear();
    this.quizService.userAnswers = [];
    this.quizService.answers = [];
    this.selectedOptionService.resetSelectionState();
    this.selectedOptionService.clearAllSelectionsForQuiz(quizId);

    // A DURABLY-COMPLETE QUESTION MUST NOT SURVIVE INTO A FRESH ATTEMPT.
    //
    // THE REGRESSION: selecting only 1 of 3 correct options on a
    // multi-answer question painted all 3 green immediately. Root cause —
    // this guard already resets score/selections for "entering Q1 fresh",
    // but never cleared the PARALLEL per-question completion authorities:
    // `_questionResolved` / `_multiAnswerCompletion` / `_multiAnswerPerfect`
    // (QuizService) and the durable verdict store (QuestionVerdictService,
    // which also backs `authorizedCorrectTexts`'s revealed-correct-set).
    // Completing a question once, then merely leaving to QuizSelection and
    // re-entering the SAME quiz (no explicit Restart), left both fully
    // populated from the EARLIER attempt. `getRevisitOptionClasses` reads
    // them unconditionally, so the first click of the NEW attempt read as
    // "already fully resolved" and painted the old reveal onto it.
    //
    // This is NOT a reopening of the earlier `resolveMultiPerfect` fix —
    // that fix stays intact (it still reads `isMultiAnswerPerfect`, never
    // the broader `isQuestionResolved`) and still correctly refuses to
    // treat a merely-RESOLVED question as PERFECT. This is a different gap
    // in the same family: `isMultiAnswerPerfect` was genuinely, correctly
    // true — just for an attempt that already ended, one this fresh start
    // never accounted for.
    //
    // Mirrors exactly what `QuizResetService`'s explicit-Restart path
    // already does (`clearAllAnswerState`, `questionVerdictService.clearAll`
    // + `clearEarnedVerdicts`) — this guard already intends "entering Q1
    // fresh" to mean a clean attempt, so completion/reveal state follows
    // the same rule its score/selection state already does. Scoped to the
    // "Start the Quiz!" button only (`resetUIAndNavigate`'s one caller) —
    // a genuine browser refresh mid-quiz never reaches this method, so the
    // refresh-restores-FET contract is untouched.
    this.quizService.clearAllAnswerState();
    this.questionVerdictService.clearAll();
    this.questionVerdictService.clearEarnedVerdicts(quizId);

    try {
      localStorage.setItem(SK_SAVED_QUESTION_INDEX, '0');
      localStorage.setItem(SK_CORRECT_ANSWERS_COUNT, '0');
      localStorage.removeItem('questionCorrectness');
      localStorage.removeItem(SK_SELECTED_OPTIONS_MAP);
      localStorage.removeItem(SK_USER_ANSWERS);
      sessionStorage.removeItem(SK_SELECTED_OPTIONS_MAP);
    } catch (err: unknown) {
      swallow('quiz-navigation.service.ts', err);
    }
  }

  /** Clears the cached explanation text and gates for a question switch. */
  public resetExplanationCaches(index: number): void {
    try {
      const ets = this.explanationTextService;
      ets._activeIndex = index;
      ets.formattedExplanationSig.set('');

      for (const subj of ets._byIndex.values()) subj?.next?.('');
      for (const gate of ets._gate.values()) gate?.next?.(false);
    } catch (err: unknown) {
      console.error(
        'QuizNavigationService.fetchAndEmitQuestion FET cache reset failed:',
        err
      );
    }
  }
}
