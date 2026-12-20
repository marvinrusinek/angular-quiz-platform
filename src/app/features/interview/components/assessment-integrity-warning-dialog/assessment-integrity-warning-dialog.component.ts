import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  inject,
  signal
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';

import { IntroExposedTextDirective } from '@shared/ui/intro-exposed-text/intro-exposed-text.directive';

/**
 * Heading-first exposure (see docs/accessibility/dialog-heading-first-exposure.md): how long the message and the button stay `inert`
 * once the heading has been focused, so the heading is the only thing in the accessibility tree when it is announced. Same technique
 * and value as the Submit Assessment and Keyboard Shortcuts dialogs.
 */
export const INTEGRITY_WARNING_SETTLE_MS = 500;

/** Safety net: if the heading never receives focus (it always does with `autoFocus: 'first-heading'`), release anyway after this long. */
export const INTEGRITY_WARNING_FALLBACK_MS = 2000;

/**
 * Calm, accessible warning shown when the user RETURNS to the assessment after a
 * focus-loss (tab switch / minimize / app switch / fullscreen exit). Reuses the
 * project's MatDialog pattern (focus trap + restore handled by MatDialog;
 * `themed-confirm-dialog` panel = dark/light themed), matching the submit dialog.
 *
 * Deliberately non-aggressive: no "cheating detected" language, a single
 * acknowledge action, and it never fails/submits/resets the assessment.
 *
 * NARRATOR: the heading is the dialog's initial focus. Open the dialog with `autoFocus: 'first-heading'` (the CDK focuses the
 * `tabindex="-1"` h2, which is not a Tab stop). The heading exposes ONE text node (the verified exposed-text pattern: the visible text is
 * `aria-hidden`), so it is announced once with one complete rectangle, and the message and the button are `inert` until
 * INTEGRITY_WARNING_SETTLE_MS after the heading has been focused (heading-first exposure), so Narrator stays on the heading and
 * Down Arrow then reads the message and the button naturally.
 */
@Component({
  selector: 'aqp-assessment-integrity-warning-dialog',
  standalone: true,
  imports: [MatButtonModule, MatDialogModule, IntroExposedTextDirective],
  template: `
    <h2
      mat-dialog-title
      class="aiw-title"
      tabindex="-1"
      (focus)="onHeadingFocus()"
    >
      <span class="aiw-title-visible" data-intro-visible aria-hidden="true"
        ><span data-intro-font-ref i18n>Assessment focus lost</span></span
      >
      <span
        [aqpIntroExposedText]="headingText"
        exposedTextMode="cover"
        exposedSingleRow
      ></span>
    </h2>
    <mat-dialog-content [attr.inert]="settling() ? '' : null">
      <p
        class="aiw-message"
        i18n
      >
        This assessment is intended to be completed without external resources. Leaving the
        assessment may be recorded.
      </p>
    </mat-dialog-content>
    <mat-dialog-actions align="end" [attr.inert]="settling() ? '' : null">
      <button
        mat-flat-button
        color="primary"
        (click)="dialogRef.close()"
        cdkFocusInitial
        i18n
      >
        Return to Assessment
      </button>
    </mat-dialog-actions>
  `,
  styles: [
    `
      .aiw-message {
        margin: 4px 0 0;
        max-width: 300px;
        line-height: 1.45;
      }
      /* The heading is the exposed text's group; the visible text is the same single line as before. */
      .aiw-title {
        position: relative;
      }
      .aiw-title:focus,
      .aiw-title:focus-visible {
        outline: none; /* a programmatic focus target (tabindex -1), not a Tab stop */
      }
      /* The directive centres its single line; justifying it makes the exposed text span the full box. */
      .aiw-title .intro-exposed-text {
        text-align: justify !important;
        text-align-last: justify !important;
      }
    `
  ],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AssessmentIntegrityWarningDialogComponent {
  readonly dialogRef = inject(
    MatDialogRef<AssessmentIntegrityWarningDialogComponent>
  );

  /** True while the message and the button are `inert` (heading-first exposure); released after the heading has settled. */
  readonly settling = signal(true);

  readonly headingText = $localize`Assessment focus lost`;

  private settleTimer: ReturnType<typeof setTimeout> | null = null;
  private fallbackTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    // Material starts the dialog surface at transform: scale(0.8) and removes it with a transition, and the exposed heading is MEASURED
    // (getBoundingClientRect, which includes transforms) in the first render. Measured at 80%, its left edge, top and width were all
    // short (the rectangle did not surround the heading) and nothing re-measures afterwards. A panel-class CSS rule cannot prevent it:
    // the CDK adds the class after the dialog has rendered, so the surface starts at 0.8 and then transitions. So this component takes
    // the scale off its own surface, with no transition, in the first render hook, before the heading is measured and focused. The
    // heading is never rewritten while it is focused, which would disturb Narrator. Only this dialog's own surface is touched.
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterNextRender(() => {
      const surface = host.closest<HTMLElement>('.mat-mdc-dialog-surface');
      if (!surface) return;
      surface.style.transition = 'none';
      surface.style.transform = 'none';
    });
    this.fallbackTimer = setTimeout(
      () => this.release(),
      INTEGRITY_WARNING_FALLBACK_MS
    );
    inject(DestroyRef).onDestroy(() => this.clearTimers());
  }

  /** The heading received focus (the CDK does that once, on open): start the settle delay. Only the first focus counts. */
  onHeadingFocus(): void {
    if (!this.settling() || this.settleTimer !== null) return;
    this.settleTimer = setTimeout(
      () => this.release(),
      INTEGRITY_WARNING_SETTLE_MS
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
