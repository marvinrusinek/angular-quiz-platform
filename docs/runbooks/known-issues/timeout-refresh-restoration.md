# Known issue: a timed-out question is not restored after a refresh

**Status:** open, pre-existing (found 2026-12-16 while verifying TODO #76; not caused by it).

## Observed
On a single-answer question: pick a wrong option, let the question timer run out (the explanation appears), then refresh the page.

- the wrong pick **loses its red** (it is rendered as an untouched option), and
- the **timer restarts** (it shows about 0:29 again) instead of the question staying expired.

## Evidence
`e2e/answer-state-refresh.spec.ts` > "a timed-out question looks the same after a refresh" fails identically on the code from before TODO #76
(run with the TODO #76 changes stashed), and with them. The test is kept as an explicit expected failure (`test.fail`) so it keeps running and
will flag itself when the issue is fixed.

## Not in scope of #76
TODO #76 persists how earlier wrong picks were judged (`earlierPickVerdicts`) in the earned-verdict snapshot. Expiry is a different path: the expired state
(timer flags, the reveal) is not part of what a refresh restores for a question that was answered wrong and then timed out.

## Next step
Decide what a refresh of an expired question should show (the reveal and explanation, locked options, no timer restart), then fix the restoration path and
remove the `test.fail` marker.

## Related pre-existing e2e failures (same area, confirmed 2026-12-16)
These six existing tests fail identically with and without the TODO #76 change (verified by running them with the change stashed): `fet-visibility-restore.spec.ts`
"Next then Previous returns to this question, with no foreign FET", `timeout-fet-refresh-restore.spec.ts` tests 1, 2, 3 and 7, and `timeout-fet-revisit.spec.ts`
"revisit to an expired-but-unanswered question". They belong to the existing "pre-existing e2e failures" item, not to #76.
