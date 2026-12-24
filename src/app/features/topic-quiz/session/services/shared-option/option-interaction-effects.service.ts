import { Service, effect, inject } from '@angular/core';

import { OptionBindings } from '@features/topic-quiz/session/models/OptionBindings.model';
import { questionTextForDisplayIndex } from '@features/topic-quiz/session/services/verdict/authorized-correctness';
import { QuestionVerdictService } from '@features/topic-quiz/session/services/verdict/question-verdict.service';

import type { SharedOptionHost } from './shared-option-host.types';

type Host = SharedOptionHost;

/**
 * Owns the SharedOptionComponent's question-transition (Q→Q) cleanup effect:
 * on an actual question-index change it strips leftover timer-expiry stamps,
 * selection/feedback/highlight state and the radio-group form value so the
 * incoming question renders clean (Angular reuses .option-row DOM nodes across
 * the @for rebuild, so per-binding flags and cssClasses otherwise persist).
 *
 * The effect must be created in the host's injection context, so this is called
 * synchronously from the component constructor — at the original position,
 * between the two UI-sync registrations, preserving creation order. The body is
 * moved verbatim; `this.` host access becomes `h.` (host-as-any), matching the
 * component's documented "services mutate these fields via host as any" pattern.
 */
@Service()
export class OptionInteractionEffectsService {
  // Per-host last-seen question index that gates the transition cleanup. A
  // WeakMap (not a single field) because this service is a root singleton, but
  // the closure variable it replaces was per-component-instance.
  private readonly lastQIdxByHost = new WeakMap<Host, number>();
  private readonly verdicts = inject(QuestionVerdictService);

  registerQuestionTransitionCleanup(host: Host): void {
    const h = host as any;
    effect(() => {
      const v = host.currentQuestionIndexInput();
      if (v !== undefined) {
        // Q→Q transition cleanup — only on an ACTUAL index change. Strip
        // leftover timer-expiry stamps and selection/feedback/highlight state
        // so the incoming question renders clean (Angular reuses .option-row
        // DOM nodes across the @for rebuild, so per-binding flags and
        // cssClasses otherwise persist). Two phases: an immediate reset and a
        // deferred (microtask) scrub gated on whether the question is resolved.
        const lastQIdx = this.lastQIdxByHost.get(host);
        if (lastQIdx !== undefined && lastQIdx !== v) {
          this.resetBindingsAndState(h, v);
          this.scheduleScrubIfUnresolved(h, v);
        }
        this.lastQIdxByHost.set(host, v);
        h.currentQuestionIndex = v;
      }
    });
  }

  /**
   * Immediate transition reset: clear timer-expiry flags, reset every binding
   * (and its option) in place, and wipe the per-question selection/feedback/
   * highlight maps plus the radio-group form value. Body verbatim from the
   * inline effect.
   */
  private resetBindingsAndState(h: any, v: number): void {
    h.timerExpiredForQuestion.set(false);
    h._timerExpiryHandled = false;
    // The persistent feedback announcer (see shared-option.component.html)
    // must not carry a verdict from the question just left into the
    // incoming one — it is never destroyed, so nothing else clears it.
    // Cancel FIRST: a still-pending deferred re-announce write (see
    // onFeedbackAnnounced's clear-then-set, needed so two consecutive
    // identical outcomes still both announce) from the question just left
    // is generation-guarded by this bump, so it can never land after this
    // clear and reintroduce the stale-verdict-on-navigation bug this clear
    // exists to prevent.
    h.cancelPendingFeedbackAnnouncement?.();
    h.announcedFeedback?.set('');
    for (const b of h.optionBindings() ?? []) {
      if (!b) continue;
      delete b._timerExpiredStamped;
      delete b._timerExpiredStampedForIndex;
      delete b._autoRevealedCorrect;
      delete b._autoRevealLocked;
      if (b.cssClasses) {
        delete b.cssClasses['correct-option'];
        delete b.cssClasses['incorrect-option'];
      }
      b.isSelected = false;
      b.disabled = false;
      b.highlight = false;
      b.showFeedback = false;
      b.highlightCorrect = false;
      b.highlightIncorrect = false;
      if (b.option) {
        b.option.selected = false;
        b.option.highlight = false;
        b.option.showIcon = false;
        b.option.active = true;
        delete b.option._autoRevealedCorrect;
        delete b.option.feedback;
      }
    }
    h.selectedOptionMap.clear();
    h.perQuestionHistory.clear();
    // Clear durable per-question click history for the INCOMING
    // question so a 2nd visit doesn't see "all incorrects already
    // clicked" and trigger autoreveal on the very first new click.
    h._multiSelectByQuestion?.delete(v);
    // Clear the durable disabled set for the INCOMING question — disabling must
    // not persist across navigation. Without this, a wrong option locked on the
    // first visit (added to disabledOptionsPerQuestion) re-applies on binding
    // regeneration and the option renders disabled-but-unhighlighted on revisit,
    // so it can't be re-clicked. (b.disabled is reset above, but the durable map
    // re-applies it.)
    h.disabledOptionsPerQuestion?.delete(v);
    h.selectedOptionHistory = [];
    h.lastFeedbackOptionId = -1;
    h.lastFeedbackQuestionIndex = v;
    h.feedbackConfigs = {};
    h.showFeedbackForOption = {};
    h.showFeedback.set(false);
    h.highlightedOptionIds.clear();
    h.flashDisabledSet.clear();
    h.lockedIncorrectOptionIds.clear();
    h.forceDisableAll.set(false);
    h._feedbackDisplay = null;
    h._lastClickFeedback = null;
    h.activeFeedbackConfig.set(null);
    // Reset the radio-group form value so Q3's index-3 click ("All of
    // the above") doesn't carry over and auto-check Q5's NgModule
    // (also at displayIndex 3). The pre-checked state suppresses
    // mat-radio-button's (change) event on subsequent clicks.
    try {
      h.form?.get('selectedOptionId')?.setValue(null, { emitEvent: false });
    } catch {
      /* ignore */
    }
  }

  /**
   * Deferred scrub: if the incoming question is NOT already resolved
   * (scored-correct / locked / multi-perfect / confirmed-correct / judged by
   * the server), queue a
   * microtask that re-scrubs the bindings and replaces each with a fresh
   * spread so OnPush option-items re-render clean. Gated this way so the click
   * pipeline's own signal writes don't get scrubbed back to false on a resolved
   * question. Body verbatim from the inline effect.
   */
  /**
   * Whether the server has already judged THIS question's selection in the
   * current quiz, right or wrong. The verdict store is keyed by quiz and exact
   * question text and is cleared when a fresh attempt starts, so a verdict here
   * belongs to this question and this attempt.
   *
   * A wrong single-answer question counts as judged but not as "scored
   * correct", so the other conditions below leave it unresolved. Scrubbing it
   * on a revisit cleared the restored selection for a moment; the component
   * then published that empty selection, and the restore published the real one
   * again, so every revisit sent two redundant checks, replayed the cue and
   * briefly disabled Next. A judged question's selection is restored from its
   * verdict, so it must not be scrubbed first.
   *
   * Only `resolved` counts. An `incomplete` (partly answered) or unjudged
   * question is still scrubbed, and an `expired` one keeps its existing path.
   */
  private hasServerVerdict(h: any, index: number): boolean {
    const quizId: string | undefined = h.quizService?.quizId;
    const text = questionTextForDisplayIndex(h.quizService, index);
    if (!quizId || !text) return false;

    return this.verdicts.verdictFor(quizId, text).phase === 'resolved';
  }

  private scheduleScrubIfUnresolved(h: any, v: number): void {
    const _res = h.questionResolution.resolveQuestionState(v, {
      includeSelections: false
    });
    const _confirmedCorrect =
      h.selectedOptionService.clickConfirmedDotStatus?.get(v) === 'correct';
    const _isResolved =
      this.hasServerVerdict(h, v) ||
      (_res.scoredCorrect && (!_res.isCanonMulti || _res.multiPerfect)) ||
      h.selectedOptionService.isQuestionLocked?.(v) === true ||
      _res.multiPerfect ||
      (!_res.isCanonMulti && _confirmedCorrect);
    if (!_isResolved) {
      queueMicrotask(() => {
        h._multiSelectByQuestion?.delete(v);
        const current = h.optionBindings() ?? [];
        for (const b of current) {
          if (!b) continue;
          delete b._timerExpiredStamped;
          delete b._timerExpiredStampedForIndex;
          delete b._autoRevealedCorrect;
          delete b._autoRevealLocked;
          // Also clear binding-level cssClasses that drive
          // ngClass — without this the `correct-option` / `selected`
          // classes persist via DOM reuse + OnPush staleness.
          if (b.cssClasses) {
            delete b.cssClasses['correct-option'];
            delete b.cssClasses['incorrect-option'];
          }
          b.isSelected = false;
          if (b.option) {
            delete b.option._autoRevealedCorrect;
            // Reset option-level state that persists on shared refs
            // across navigations — without this, prior-visit clicks
            // make preserveOptionHighlighting re-render them as
            // highlighted on revisit.
            b.option.selected = false;
            b.option.highlight = false;
            b.option.showIcon = false;
          }
        }
        // Replace EACH binding object with a fresh spread (not just
        // the array reference) so OnPush option-items see their
        // individual input ref change and re-render. Without this,
        // in-place mutations are invisible to change detection and
        // leftover inline styles + cssClasses persist on DOM-reused
        // elements (mat-checkbox keeps mat-mdc-checkbox-checked, etc.).
        h.optionBindings.set(
          current.map((b: OptionBindings) => (b ? { ...b } : b))
        );
        h.cdRef.markForCheck();
      });
    }
  }
}
