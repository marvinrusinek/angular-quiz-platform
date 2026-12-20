# Timeout state after a refresh (TODO #81): RESOLVED, with remaining pre-existing e2e failures listed

**Status:** fixed in the #76 follow-up / #80 / #81 release (2026-12-17). Originally found 2026-12-16 while verifying TODO #76.

## The bug (resolved)
Pick an answer (or none), let the question timer expire, refresh. The wrong pick lost its red, the timer restarted at 0:29, the explanation and locks were lost, Next could be
disabled, and returning to the question could show "We couldn't verify your answer".

## Root causes and fixes
- The server's receipts are stateless: a refresh obtains a brand-new `/questions/start` deadline, so the page restarted a fresh countdown. A question whose durable
  (earned-verdict) snapshot is expired now comes back expired after a refresh (`TimerService.restoreExpiredAfterRefresh`, only when it did not expire in this page load).
- The restored page re-sent an empty `/check` (the timeout reveal) with the new, unexpired receipt; the server answered `incomplete`, the client rejected it and set the
  verdict to `error` (the notice). An already-settled expiry is now answered from the stored verdict with no request (`QuestionVerdictService.settledExpiry`, live store or
  persisted snapshot, used by `revealExpiredQuestion` and `checkAnswer`). Genuine failures are still errors.
- Picks made before the expiry (single and multiple answer) are restored and repainted, Next stays enabled (`performPreLoadReset`), the dot keeps its status, and the existing
  advance-cue pulse (`advanceCue()`) also marks an expired question, live or restored, on Next and Show Results.
- Regression coverage: `e2e/answer-state-refresh.spec.ts` (the former expected-failure test now passes and is a normal test; unanswered, single-answer and multiple-answer
  expiry-refresh cases), plus the Jest specs added with each fix.

## Remaining PRE-EXISTING failures (not caused by #76 / #80 / #81; identical on the code from before them)
These existing e2e tests failed before this work (verified by running them with the changes stashed) and are tracked with the older "pre-existing e2e failures" item:
- `fet-visibility-restore.spec.ts`: "Next then Previous returns to this question, with no foreign FET"
- `timeout-fet-refresh-restore.spec.ts`: tests 2 and 3 (tests 1 and 7 now pass)
- `timeout-fet-revisit.spec.ts`: "revisit to an expired-but-unanswered question: correct nav-derived message"

Anything failing outside this list in a future run is a NEW regression.

## Known, by design (not part of this work)
A new browser tab shares localStorage with the original, so the persisted dot statuses (`quiz_dot_status_<quizId>`) are inherited there; session state is not.

## Additional PRE-EXISTING e2e failures found 2026-12-18 (identical on d52ef076, verified in an isolated worktree with the same harness)
- `completion-checkmark.spec.ts`: expects the tile icon text `done`; the app renders `check_circle` (STALE test expectation; the app icon is correct and was not changed).
- `expired-revisit-option-state.spec.ts` CASE A, B, C: after Next then Previous the heading shows the explanation (FET) instead of the question text; same class as the "FET heading" failures above.
- `quiz-selection-tile-a11y.spec.ts:88` "after a REAL completion...": times out waiting for `.start-btn` (page stays on "Loading…"; the harness logs "Quiz was not found or failed to load").
- `quiz-selection-progress-gate.spec.ts` Case A: the `Submit Assessment?` duplicate-locator failure (already baseline).

## Stale selector, found 2026-12-19 (NOT related to #87; identical on d52ef076)
`e2e/multi-answer-incremental-highlight.spec.ts:284` ("completing a 3-correct question once, then re-entering the SAME quiz…", test at :241) and `e2e/quiz-reentry-presentation-reset.spec.ts:107,142` click `a[matTooltip="Back to Quiz Selection"]`. The quiz-header logo is a `<button class="quiz-header__logo">` (`quiz-header.component.html:3-7`), so the selector can never match. Confirmed on baseline (same TimeoutError). The application is correct; the specs need a selector update (not done: not part of #87). `quiz-reentry-presentation-reset.spec.ts` was not run in this session.
