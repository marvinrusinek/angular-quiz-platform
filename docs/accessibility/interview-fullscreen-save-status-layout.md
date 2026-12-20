# Interview Mode: answer rectangle shifted for a moment in full screen (fixed 2026-12-20)

**Symptom (owner, Windows Narrator + Chrome):** in full screen only, selecting an answer option drew Narrator's rectangle shifted down and to the right for about half a second before it correctly surrounded the whole option. Normal (windowed) mode was fine. Single- and multiple-answer questions.

**Cause (measured, headless Chromium, not a Narrator guess):** the "Saving…" status line (`p.interview-save--pending`) is inserted into the page flow while an answer is being saved and removed when the save returns. Full screen centres the whole session vertically (`:fullscreen .interview-session { justify-content: center }`), so inserting and removing a line of height H moves every option by H/2 (19.8 px measured) for the duration of the save (0.7–1.1 s, i.e. the save latency). Narrator reads the element's position when it acts on the change, so its rectangle was drawn at the old position. Windowed mode is top-anchored, so the same line appears below the options and nothing moves.

**Fix:** `.interview-save-slot` always occupies the height of the "Saving…" line: a hidden (`visibility: hidden`, `aria-hidden="true"`) copy of the line shares ONE grid cell with the live status, so the status appearing and disappearing no longer changes the page height. The live-region markup (`role="status"` / `role="alert"`, classes, text, Retry button) is unchanged. Trade-off: about 40 px of permanent blank space below the options.

**Measured after the fix:** in full screen the option row keeps one box for the whole save (single-answer measured; a multi-answer question was not drawn in the full-screen runs, but it uses the identical status line). Owner verification with Narrator: PASS (2026-12-20).

Probe (kept outside the repository): Desktop\a11y-patches\fullscreen-option-probe.js.
