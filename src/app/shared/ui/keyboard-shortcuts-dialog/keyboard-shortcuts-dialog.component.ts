import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  inject,
  signal,
  viewChildren
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef
} from '@angular/material/dialog';
import { take } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';

import { IntroExposedTextDirective } from '@shared/ui/intro-exposed-text/intro-exposed-text.directive';

/**
 * Which surface the dialog is documenting. The two modes support genuinely
 * different keyboard interactions, so the content differs — but the component,
 * template and styles are shared rather than duplicated.
 */
export type KeyboardShortcutsMode = 'quiz' | 'interview';

export interface KeyboardShortcutsDialogData {
  mode?: KeyboardShortcutsMode;
}

/**
 * Heading-first exposure (Interview Mode only; see docs/accessibility/dialog-heading-first-exposure.md): how long everything after
 * the heading stays `inert` once the heading has been focused. Same technique and value as the Submit Assessment dialog.
 */
export const KEYBOARD_SHORTCUTS_SETTLE_MS = 500;

/**
 * Safety net: if the heading never receives focus (it always does with `autoFocus: 'first-heading'`), the dialog is released
 * anyway after this long, so its content can never stay inert.
 */
export const KEYBOARD_SHORTCUTS_FALLBACK_MS = 2000;

/**
 * Presentational dialog listing keyboard shortcuts. Apart from the Narrator heading-first staging below it holds no state and
 * injects no services beyond its dialog data — it closes via the `mat-dialog-close` directive.
 *
 * Open it with MatDialog and pass `ariaLabelledBy` so screen readers announce
 * it correctly (see QuizHeaderComponent for the topic quiz and
 * InterviewSessionComponent for the assessment).
 *
 * MODE: defaults to 'quiz' when no data is supplied, so existing callers keep
 * working unchanged. Pass `data: { mode: 'interview' }` for Interview Mode,
 * which documents ONLY the interactions that actually work there.
 *
 * NARRATOR, both modes (techniques of the verified Submit Assessment dialog; the Topic Quiz dialog got them after Interview Mode):
 *  - the heading and every shortcut row use the exposed-text pattern: the visible markup is `aria-hidden` and ONE transparent
 *    text node is exposed per stop, so the heading and each shortcut + its description are announced together as one item with
 *    one complete rectangle. The visible layout is unchanged;
 *  - heading-first exposure: open the dialog with `autoFocus: 'first-heading'` (the CDK focuses the `tabindex="-1"` h2) and no
 *    `ariaDescribedBy` (the subtitle is read in reading order instead of as an extra announcement). Until
 *    KEYBOARD_SHORTCUTS_SETTLE_MS after the heading is focused the content and the Close button are `inert`, so the heading is
 *    the only thing in the accessibility tree when it is announced; then they are released. Escape works throughout;
 *  - Material scales the dialog surface in from 80%, which made the exposed text be measured at 80%: the component takes the scale off
 *    its own surface in the first render hook (a panel-class CSS rule cannot: the CDK adds the class after the first render), and
 *    the rows are measured again once the dialog is open.
 * The two modes only differ in their content and spoken phrases.
 */
@Component({
  selector: 'aqp-keyboard-shortcuts-dialog',
  standalone: true,
  imports: [
    MatButtonModule,
    MatDialogModule,
    MatIconModule,
    IntroExposedTextDirective
  ],
  templateUrl: './keyboard-shortcuts-dialog.component.html',
  styleUrls: ['./keyboard-shortcuts-dialog.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class KeyboardShortcutsDialogComponent {
  private readonly data = inject<KeyboardShortcutsDialogData | null>(
    MAT_DIALOG_DATA,
    {
      optional: true
    }
  );

  readonly mode: KeyboardShortcutsMode = this.data?.mode ?? 'quiz';
  readonly isInterview = this.mode === 'interview';

  /** True while everything after the heading is `inert` (heading-first exposure, see the class comment). */
  readonly settling = signal(true);

  // What Narrator reads: the heading and, per row, the key(s) and the description as ONE phrase. The key names match the aria-labels
  // the visible keycaps already carry.
  readonly headingText = this.isInterview
    ? $localize`Assessment Keyboard Shortcuts`
    : $localize`Keyboard Shortcuts`;
  readonly spoken = {
    previous: $localize`Left arrow key, Previous Question`,
    next: $localize`Right arrow key, Next Question (once answered)`,
    tab: $localize`Tab key, Move to the next control (options, pagination, Submit)`,
    shiftTab: $localize`Shift plus Tab keys, Move to the previous control`,
    enter: $localize`Enter key, Activate the focused button or control`,
    options: $localize`Up arrow and Down arrow keys, Move between answer options while an option is focused`,
    escape: $localize`Escape key, Exit Full Screen (Focus Change Recorded)`,
    closeDialog: $localize`Escape key, Close this dialog`
  };
  /** The Topic Quiz rows, in reading order. */
  readonly spokenQuiz = {
    option1: $localize`1 key, Select option 1`,
    option2: $localize`2 key, Select option 2`,
    option3: $localize`3 key, Select option 3`,
    option4: $localize`4 key, Select option 4`,
    previous: $localize`Left arrow key, Previous Question`,
    next: $localize`Right arrow key, Next Question`,
    close: $localize`Escape key, Close dialog`
  };

  /** The exposed text of the shortcut rows (not the heading, which is focused and being read). */
  private readonly rowTexts = viewChildren('rowText', {
    read: IntroExposedTextDirective
  });
  private readonly dialogRef = inject(MatDialogRef, { optional: true });
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private destroyed = false;

  private settleTimer: ReturnType<typeof setTimeout> | null = null;
  private fallbackTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    // Material starts the dialog surface at transform: scale(0.8) (removed with a transition) and the exposed heading is MEASURED in
    // the first render with getBoundingClientRect, which includes transforms: fitted at 80%, its rectangle did not surround the
    // heading. A panel-class CSS rule cannot prevent this (the CDK adds the class after the first render), and the heading must not
    // be rewritten while it is focused, so this component takes the scale and the transition off its own surface in the first render
    // hook, before the exposed text is measured and before the CDK focuses the heading. Same fix as the Assessment focus lost dialog.
    afterNextRender(() => {
      const surface = this.host.nativeElement.closest<HTMLElement>(
        '.mat-mdc-dialog-surface'
      );
      if (!surface) return;
      surface.style.transition = 'none';
      surface.style.transform = 'none';
    });
    this.fallbackTimer = setTimeout(
      () => this.release(),
      KEYBOARD_SHORTCUTS_FALLBACK_MS
    );
    inject(DestroyRef).onDestroy(() => {
      this.destroyed = true;
      this.clearTimers();
    });

    // Material opens the dialog with its surface at transform: scale(0.8) and only removes it when the open animation is over. The
    // rows' exposed text is measured when it first renders (getBoundingClientRect includes transforms) and a ResizeObserver
    // ignores transforms, so it was fitted at 80% of the real size. Measure the rows again from the visible content once the
    // dialog is fully open. The rows are still inert then (see settling), so rewriting their text is not seen by Narrator; the
    // heading is not touched.
    this.dialogRef
      ?.afterOpened()
      .pipe(take(1), takeUntilDestroyed())
      .subscribe(() => this.refitWhenNotScaled());
  }

  /**
   * afterOpened fires when Material's open timer elapses, which can be a frame before the surface's scale transition has really
   * reached 1 (a re-measure then came out about 4% small, and differently from load to load). Wait, frame by frame, until the
   * surface has no transform any more; give up after a few frames so the rows are always re-measured while still inert.
   */
  private refitWhenNotScaled(frame = 0): void {
    if (this.destroyed) return;
    const surface = this.host.nativeElement.closest('.mat-mdc-dialog-surface');
    const transform = surface ? getComputedStyle(surface).transform : 'none';
    const scaled =
      transform !== 'none' &&
      transform !== 'matrix(1, 0, 0, 1, 0, 0)' &&
      transform !== '';
    if (scaled && frame < 20) {
      requestAnimationFrame(() => this.refitWhenNotScaled(frame + 1));
      return;
    }
    this.refitRows();
  }

  /** Re-measure the shortcut rows' exposed text against the visible content (see the constructor). */
  refitRows(): void {
    for (const text of this.rowTexts()) text.refit();
  }

  /** The heading received focus (the CDK does that once, on open): start the settle delay. Only the first focus counts. */
  onHeadingFocus(): void {
    if (!this.settling() || this.settleTimer !== null) return;
    this.settleTimer = setTimeout(
      () => this.release(),
      KEYBOARD_SHORTCUTS_SETTLE_MS
    );
  }

  private release(): void {
    this.clearTimers();
    this.settling.set(false);
  }

  private clearTimers(): void {
    if (this.settleTimer !== null) clearTimeout(this.settleTimer);
    if (this.fallbackTimer !== null) clearTimeout(this.fallbackTimer);
    this.settleTimer = null;
    this.fallbackTimer = null;
  }
}
