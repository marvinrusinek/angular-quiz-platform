import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Topic Quiz: focus moves to Next (Show Results on the last question) after a CONFIRMED correct answer.
 * The behaviour is exercised end to end in the browser; these tests pin the rules in the source so none of them can be dropped:
 * every guard that keeps focus from moving when it should not, and the ring that makes the hand-off visible in both themes.
 */
describe('QuizComponent: focus follows a correct answer to Next / Show Results', () => {
  const dir = join(
    process.cwd(),
    'src/app/features/topic-quiz/session/pages/quiz'
  );
  const ts = readFileSync(join(dir, 'quiz.component.ts'), 'utf8').replace(
    /\r\n/g,
    '\n'
  );
  const html = readFileSync(join(dir, 'quiz.component.html'), 'utf8');
  const scss = readFileSync(join(dir, 'quiz.component.scss'), 'utf8').replace(
    /\r\n/g,
    '\n'
  );
  const effect =
    /private readonly focusAdvanceOnCorrectResolution = effect\(\(\) => \{[\s\S]*?\n  \}\);/.exec(
      ts
    )![0];
  const squash = (x: string): string => x.replace(/\s+/g, '');
  const flat = squash(effect);

  it('fires only on a backend-confirmed CORRECT resolution (a partial selection or a wrong answer is not one)', () => {
    expect(flat).toContain(squash("state?.phase === 'resolved' && state.isResolvedCorrect === true"));
  });

  it('never fires after a timer expiry', () => {
    expect(flat).toContain(squash("if (this.currentQuestionTimerExpired()) return;"));
  });

  it('a revisit or a typed URL never moves focus: only an answer given on THIS visit, or a RELOAD of this very question, counts', () => {
    expect(flat).toContain(squash('const answeredNow = this.quizStateService.wasInteractedThisVisit(idx);'));
    expect(flat).toContain(squash("if (!answeredNow && !restoredByReload) return;"));
  });

  it('restores focus after a refresh ONLY for the reloaded direct-entry question, once the arrival focus is in place', () => {
    expect(flat).toContain(squash("loadedNavigationType() === 'reload'"));
    expect(flat).toContain(squash('this.quizNavigationService.directEntryIndexSig() === idx'));
    expect(flat).toContain(squash('this.arrivalFocusedIndex() === idx'));
  });

  it('the arrival focus signals when it has been placed, so the restore runs AFTER the header logo focus instead of being stolen by it', () => {
    expect(ts).toMatch(
      /this\.lastFocusedQuestionIndex = idx;\n\s*this\.arrivalFocusedIndex\.set\(idx\);/
    );
  });

  it('for an answer given now, waits until the outcome has been ANNOUNCED (a reload has no new outcome to announce)', () => {
    expect(flat).toContain(squash('announcementSeq()'));
    expect(flat).toContain(squash('if (answeredNow && announced <= announcedBaseline) return;'));
  });

  it('recognises the announcement made for THIS answer even when ariaNotify() delivered it in the same flush that resolved the verdict', () => {
    // the baseline is the count seen while this question's answer was being verified (phase `checking`), per question index, so a multi-answer
    // completion is recognised and an earlier partial / wrong answer's announcement is not
    expect(flat).toContain(squash("if (state?.phase === 'checking')"));
    expect(flat).toContain(squash('this.checkingBaseline = { idx, seq: announced, focused: document.activeElement };'));
    expect(flat).toContain(squash('this.checkingBaseline?.idx === idx ? this.checkingBaseline.seq : this.seqWhenResolved'));
  });

  it('never takes focus back once the user has moved to another question', () => {
    expect(flat).toContain(squash('if (this.currentQuestionIndex() !== idx) return;'));
  });

  it('never takes focus from a control the user moved to while the answer was being verified', () => {
    expect(flat).toContain(squash('focused: document.activeElement'));
    expect(flat).toContain(squash('if (held?.isConnected && document.activeElement !== held) return;'));
  });

  it('needs the destination enabled: Next must be enabled, Show Results must be shown and allowed', () => {
    expect(flat).toContain(squash('this.shouldShowResultsButton && this.resultsButtonEnabled : this.nextButtonEnabled()'));
    expect(flat).toContain(squash("if (!enabled) return;"));
    expect(flat).toContain(squash("if (!button || button.disabled) return;"));
  });

  it('focuses ONCE per resolution: a latch, released when the question is no longer resolved-correct', () => {
    expect(flat).toContain(squash("if (this.focusedForResolutionIndex === idx) return;"));
    expect(flat).toContain(squash("this.focusedForResolutionIndex = idx;"));
    expect(flat).toContain(squash("if (this.focusedForResolutionIndex === idx) this.focusedForResolutionIndex = null;"));
  });

  it('uses the render lifecycle (no timers), focuses the right button, and NEVER advances the question', () => {
    expect(flat).toContain(squash('afterNextRender('));
    expect(effect).not.toMatch(/setTimeout|setInterval|requestAnimationFrame/);
    expect(flat).toContain(squash('isLast ? this.showResultsButtonEl() : this.nextButtonEl()'));
    expect(effect).not.toMatch(
      /advanceToNextQuestion|advanceToResults|router\.navigate|\.click\(\)/
    );
  });

  it('the template exposes both buttons to the effect', () => {
    expect(html).toMatch(/#nextBtnEl/);
    expect(html).toMatch(/#showResultsBtn/);
  });

  it('gives the programmatic focus a prominent ring in BOTH themes (a mouse-driven programmatic focus does not match :focus-visible)', () => {
    expect(flat).toContain(squash("focusWithRing(button, 'auto-focus-ring')")); // the ring stays for as long as the button really holds focus
    expect(effect).not.toMatch(/addEventListener\('blur'/); // no ad-hoc blur handler that a window blur could trigger
    expect(scss).toMatch(
      /\.nav-btn\.auto-focus-ring,\s*\n\.show-results-btn\.auto-focus-ring \{[^}]*outline: 3px solid #0b57d0 !important;/
    );
    expect(scss).toMatch(
      /\[data-theme='dark'\] \.nav-btn\.auto-focus-ring,[\s\S]*?outline-color: #8ab4ff !important;/
    );
  });
});

describe('QuizComponent: persistent pulsing cue on Next / Show Results after a confirmed correct answer', () => {
  const dir = join(
    process.cwd(),
    'src/app/features/topic-quiz/session/pages/quiz'
  );
  const ts = readFileSync(join(dir, 'quiz.component.ts'), 'utf8').replace(
    /\r\n/g,
    '\n'
  );
  const html = readFileSync(join(dir, 'quiz.component.html'), 'utf8');
  const scss = readFileSync(join(dir, 'quiz.component.scss'), 'utf8').replace(
    /\r\n/g,
    '\n'
  );
  const method = /\n  advanceCue\(\): boolean \{[\s\S]*?\n  \}/.exec(ts)![0];
  const squash = (x: string): string => x.replace(/\s+/g, '');
  const flatMethod = squash(method);

  it('is DERIVED from the existing verdict, never stored: a backend-confirmed correct resolution, not expired, destination open', () => {
    expect(flatMethod).toContain(
      squash("state?.phase === 'resolved' && state.isResolvedCorrect === true")
    );
    expect(flatMethod).toContain(squash('this.currentQuestionTimerExpired()'));
    expect(flatMethod).toContain(
      squash(
        'this.shouldShowNextButton() ? this.nextButtonEnabled() : this.shouldShowResultsButton && this.resultsButtonEnabled'
      )
    );
    expect(method).not.toMatch(/sessionStorage|localStorage|\.set\(|signal\(/); // no new state, no new persistence
  });

  it('is independent of keyboard focus and of the focus effect (it reads no focus state)', () => {
    expect(method).not.toMatch(
      /activeElement|focus|wasInteractedThisVisit|announcementSeq/
    );
  });

  it('is bound to BOTH buttons through one class', () => {
    expect(html).toMatch(
      /#nextBtnEl\s*\n\s*\[class\.advance-cue\]="advanceCue\(\)"/
    );
    expect(html).toMatch(
      /#showResultsBtn\s*\n\s*\[class\.advance-cue\]="advanceCue\(\)"/
    );
  });

  it('pulses with a CSS animation only: slow, box-shadow based (no layout shift), infinite, no JavaScript timers', () => {
    expect(scss).toMatch(
      /animation: advance-cue-pulse 2\.2s ease-in-out infinite;/
    );
    const frames = /@keyframes advance-cue-pulse \{[\s\S]*?\n\}/.exec(scss)![0];
    expect(frames).toContain('box-shadow');
    expect(frames).not.toMatch(
      /transform|width|height|margin|padding|top|left|opacity/
    );
    expect(method).not.toMatch(/setTimeout|setInterval|requestAnimationFrame/);
  });

  it('supports light and dark themes', () => {
    expect(scss).toContain('--advance-cue-rgb: 11, 87, 208;');
    expect(scss).toMatch(
      /\[data-theme='dark'\] \.nav-btn\.advance-cue,[\s\S]*?--advance-cue-rgb: 138, 180, 255;/
    );
  });

  it('respects prefers-reduced-motion with a persistent STATIC highlight that also wins over the focused-button shadow', () => {
    const block =
      /@media \(prefers-reduced-motion: reduce\) \{\s*\n\s*\.nav-btn\.advance-cue,[\s\S]*?\n\}/.exec(
        scss
      )![0];
    expect(block).toContain('animation: none;');
    expect(block).toMatch(
      /box-shadow: 0 0 0 6px rgba\(var\(--advance-cue-rgb\), 0\.4\) !important;/
    );
  });

  it('keeps the focus ring (outline) and the pulse (glow) from fighting: the focus ring no longer sets a box-shadow', () => {
    const ring =
      /\.nav-btn\.auto-focus-ring,\s*\n\.show-results-btn\.auto-focus-ring \{[^}]*\}/.exec(
        scss
      )![0];
    expect(ring).toContain('outline: 3px solid #0b57d0 !important;');
    expect(ring).not.toContain('box-shadow');
  });
});
