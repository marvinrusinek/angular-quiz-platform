/**
 * Single-source heading-derivation model (Stage 1 of the heading/FET state-model
 * refactor — see E6_FET_STATE_MACHINE_DESIGN.md §7).
 *
 * The `<h3 #qText>` heading is currently produced by 5+ competing imperative
 * writers (writeQText/qTextHtmlSig, questionHeadingService.setHtml,
 * computeIntendedQText, the timer-expiry DOM write, the MutationObserver
 * watchdog) plus a chain of gates in cqc-fet-guard. This pure function is the
 * intended REPLACEMENT decision: given the resolved state for a question,
 * return the heading HTML — question(+banner) or the FET.
 *
 * It is intentionally UNUSED for now. Stage 2 runs it in shadow mode (compute +
 * compare against the live heading, dev-log mismatches) to validate it matches
 * the current behavior across every scenario BEFORE anything is switched over.
 * Keep it PURE (no services, no DOM, no signals) so it stays trivially testable.
 */

export interface HeadingInputs {
  /** Question text already with the multi-answer banner attached when applicable
   *  (i.e. what should show while NOT displaying the FET). */
  questionHtml: string;
  /** Formatted explanation text (FET) for this question, or '' if not available. */
  fetHtml: string;
  /** Pristine: does this question have >1 correct option? */
  isMultiAnswer: boolean;
  /** Multi-answer completed — every pristine-correct option selected
   *  (a.k.a. multiAnswerCompletion / fetBypass for this index). */
  isMultiAnswerComplete: boolean;
  /** Single-answer answered correctly (the pristine-correct option selected). */
  isSingleAnswered: boolean;
  /** The per-question countdown expired for this question. */
  isTimedOut: boolean;
  /** A real in-session interaction happened for this question. */
  hasInteracted: boolean;
  /** Options have rendered for this index. False during a cold load / reload
   *  before options arrive — we must never show a stale FET then (§5.3). */
  optionsReady: boolean;
  /** Navigated here (revisit). NOTE: this is a coarse signal — it is NOT reliably
   *  cleared when the user answers a question reached by navigation, so on its own
   *  it produces a FALSE NEGATIVE on a genuine completion view. Pair it with
   *  `interactedThisVisit` (below): a revisit suppresses the FET only when the user
   *  has NOT interacted this visit (§5.2, §5.11). */
  isNavigatingToPrevious: boolean;

  /** The user made a genuine interaction (option click) with THIS question on
   *  THIS visit. Race-immune: set synchronously on the click, cleared on
   *  navigation (QuizStateService.wasInteractedThisVisit). Distinguishes the live
   *  answer view (FET) from a revisit of an already-answered question (question
   *  text) even when isNavigatingToPrevious is stale-true. */
  interactedThisVisit: boolean;

  /** Interview Mode: feedback is DEFERRED until submission, so the heading must
   *  ALWAYS show the question text and NEVER the FET, regardless of answered/
   *  timeout state. Optional so existing (immediate-feedback) callers are
   *  unaffected — undefined behaves exactly as before. */
  deferFeedback?: boolean;

  /** The verdict has EARNED the reveal — expired (genuine timeout, whatever
   *  was or wasn't selected), or resolved WITH the completion condition met
   *  (single/trueFalse: the pick was correct; multi-answer: nothing correct
   *  remains outstanding). NOT the same thing as "the verdict is terminal": a
   *  wrong single-answer pick is also `phase: 'resolved'` (the shipped rule
   *  is that any valid submission resolves, right or wrong), and that must
   *  NOT earn the reveal — the player keeps trying. Computed once, upstream,
   *  from the same authority (`allCorrectSelectedFromVerdict`) the
   *  multi-answer completion check already uses, so this model does not
   *  re-decide correctness itself.
   *
   *  Survives a reload the same way the verdict itself does (restored from
   *  `earned-verdict-storage.ts`), which is the whole reason this field
   *  exists: `isTimedOut` is a LIVE timer signal only (reset on every
   *  reload), and `hasInteracted` is persisted but the live selection data
   *  `isSingleAnswered`/`isMultiAnswerComplete` need is not — neither can be
   *  trusted alone to restore an earned reveal after a reload. Optional so
   *  existing callers are unaffected — undefined behaves as `false`. */
  verdictEarnedReveal?: boolean;

  /** The authoritative verdict says this question was ANSWERED CORRECTLY: resolved with the completion condition met
   *  (single/trueFalse: the pick was correct; multi-answer: every correct option is selected). Unlike
   *  `verdictEarnedReveal` it is false for a genuine timeout (an expired verdict), a wrong single pick and an
   *  incomplete multi-answer selection. A revisit of a correctly answered question shows its stored explanation again,
   *  so this exempts it from the revisit guard; every other revisit is unchanged. Optional: undefined behaves as
   *  `false`. */
  verdictAnsweredCorrectly?: boolean;

  /** The authoritative verdict is EXPIRED: the server (not the local timer) declared this question's deadline passed. A
   *  revisit of such a question shows its stored explanation again, exactly as a correctly answered one does, so this
   *  exempts it from the revisit guard too. The local timer reaching zero is never enough: only a verdict whose phase is
   *  `expired` sets this. Optional: undefined behaves as `false`. */
  verdictExpired?: boolean;

  /** The browser landed on THIS question by DIRECT URL ENTRY (typed, bookmarked or reloaded) and has not left it in the app.
   *  Existing verdicts and cached explanations must not replace the question text on arrival, so the heading shows the
   *  question; only a genuine answer completion or a live timeout during the current visit reveals the explanation. In-app
   *  revisits (Next / Previous / dots) are unaffected. Optional: undefined behaves as `false`. */
  directEntry?: boolean;

  /** The direct entry is a browser RELOAD (refresh) of this question, not a typed / bookmarked / history URL. A reload of a question the
   *  verdict already says was ANSWERED CORRECTLY continues to show its explanation (the answer survived the reload, so does its reveal);
   *  every other direct entry still opens on the question text. Optional: undefined behaves as `false`. */
  directEntryIsReload?: boolean;
}

/**
 * Decide whether the heading should show the FET (vs the question + banner).
 *
 * Rules distilled from this codebase's behavior (resolveDisplayText /
 * computeIntendedQText / the multi-answer heading rule + the §5 contract):
 *  - Cold load (options not ready) never shows the FET — only the question.
 *  - On a revisit (navigated here, not re-answered) the FET is suppressed for a
 *    timed-out, wrong, partial or unanswered question; it shows only on the live
 *    answer view. A question the verdict says was ANSWERED CORRECTLY, or whose
 *    verdict is EXPIRED (declared by the server), is the exception: its stored
 *    explanation shows again on a revisit.
 *  - A first-time timeout on the live view reveals the FET (no interaction).
 *  - Otherwise the FET shows only after a real interaction AND the question is
 *    "done": multi-answer fully selected, or single-answer answered correctly.
 *  - In-progress / unanswered multi-answer keeps the question + banner.
 *
 * Branch order is the precedence: cold-load and revisit both override timeout,
 * and revisit overrides a still-set resolution flag.
 */
export function shouldShowFet(i: HeadingInputs): boolean {
  // Interview Mode: correctness feedback is deferred until submission — the
  // heading stays on the question text for the entire interview. Highest
  // precedence so it overrides timeout/answered/revisit alike.
  if (i.deferFeedback) {
    return false;
  }
  if (!i.optionsReady) {
    return false;
  }
  // DIRECT URL ENTRY shows the question text first, whatever the stored verdict or cache says. It yields to a genuine
  // interaction or a LIVE timeout during this visit (both are real reveals).
  // EXCEPT a RELOAD of a question already answered correctly: its restored explanation is shown again, like an in-app revisit of one.
  if (
    i.directEntry === true &&
    !i.interactedThisVisit &&
    !i.isTimedOut &&
    !(i.directEntryIsReload === true && i.verdictAnsweredCorrectly === true)
  ) {
    return false;
  }
  // A LIVE timeout overrides the revisit guard. `isTimedOut`
  // (expiredForQuestionIndexSig === idx) is reset on every nav away from a
  // question, so it is only ever true for the question that just timed out on
  // this visit — never a genuine backward revisit (which reads isTimedOut=false
  // and is still suppressed by the branches below). Without this exclusion the
  // fast-path (Q2+) timeout was blocked because isNavigatingToPrevious can remain
  // stale-true after a forward Next and interactedThisVisit is false on a timeout.
  // EXCEPT a question the authoritative verdict says was answered correctly: returning to it shows its stored explanation
  // again (rendering it is not a new interaction — nothing is marked, selected or scored by showing it).
  if (
    i.isNavigatingToPrevious &&
    !i.interactedThisVisit &&
    !i.isTimedOut &&
    i.verdictAnsweredCorrectly !== true &&
    i.verdictExpired !== true
  ) {
    return false;
  }
  if (i.isTimedOut) {
    return true;
  }
  if (i.verdictEarnedReveal === true) {
    // The verdict has ALREADY earned the reveal (see the field doc) — live
    // this session or restored after a reload. The revisit guard above
    // already filters out an in-SPA Previous/return, so reaching this point
    // means the reveal is only now being (re)displayed, not re-shown.
    //
    // Checked ahead of `hasInteracted` deliberately: `hasInteracted` is
    // ITSELF persisted across a reload (quizstate.service.ts), so it can be
    // stale-true for a question answered before the reload even though the
    // LIVE selection data that `isSingleAnswered`/`isMultiAnswerComplete`
    // depend on (`selectedOptionService.selectedOptionsMap`) is not — that
    // combination used to fall through to the interaction branches below and
    // read the earned answer as unresolved. The verdict is the one source
    // that is durable and authoritative for both cases alike.
    //
    // Deliberately NOT a shortcut around the interaction branches below —
    // `verdictEarnedReveal` is false for a resolved-but-wrong single pick and
    // for an incomplete/partial multi-answer selection (see heading-inputs.ts),
    // so those still fall through and correctly return false.
    return true;
  }
  if (!i.hasInteracted) {
    return false;
  }
  if (i.isMultiAnswer) {
    return i.isMultiAnswerComplete;
  }
  return i.isSingleAnswered;
}

/** The single source of truth for the heading HTML. Falls back to the question
 *  HTML whenever the FET should show but no FET text is available.
 *
 *  Genuine timer expiry is NOT special-cased: `shouldShowFet` already decides
 *  a timeout earns the reveal (see its `isTimedOut` branch), and once earned
 *  it renders through the exact same path as any other reveal — the composed
 *  explanation prose, with no "Time's up" / "Correct answer" / "Explanation:"
 *  wrapper. The explanation text itself already names the correct option(s)
 *  ("Option 1 is correct because..."), so nothing is lost by not repeating it
 *  in a separate line. */
export function deriveHeadingHtml(i: HeadingInputs): string {
  if (!shouldShowFet(i)) return i.questionHtml;
  return i.fetHtml.trim().length > 0 ? i.fetHtml : i.questionHtml;
}
