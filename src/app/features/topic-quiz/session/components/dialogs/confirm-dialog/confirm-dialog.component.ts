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
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef
} from '@angular/material/dialog';

import { IntroExposedTextDirective } from '@shared/ui/intro-exposed-text/intro-exposed-text.directive';

export interface ConfirmDialogData {
  title?: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  confirmColor?: 'primary' | 'warn';
}

/**
 * Heading-first exposure (see docs/accessibility/dialog-heading-first-exposure.md): how long the message and the buttons stay `inert`
 * once the heading has been focused, so the heading is the only thing in the accessibility tree when it is announced.
 */
export const CONFIRM_DIALOG_SETTLE_MS = 500;

/** Safety net: if the heading never receives focus (it always does with `autoFocus: 'first-heading'`), release after this long. */
export const CONFIRM_DIALOG_FALLBACK_MS = 2000;

/**
 * Themed confirmation dialog (today: "Restart the quiz?" in Topic Quiz).
 *
 * NARRATOR (the verified recipe of the Submit Assessment, Assessment focus lost and Keyboard Shortcuts dialogs): open it with
 * `autoFocus: 'first-heading'` and `restoreFocus: true`. The heading is an exposed-text `h2` (`tabindex="-1"`, not a Tab stop) that the
 * CDK focuses, announced once with one complete rectangle; the message is ONE exposed phrase with one rectangle; the message and the
 * buttons are `inert` until CONFIRM_DIALOG_SETTLE_MS after the heading is focused (2 s fallback). The component also takes Material's
 * scale-in off its own surface in the first render hook, so both exposed texts are measured at full size (a panel-class CSS rule cannot:
 * the CDK adds the class after the first render).
 */
@Component({
  selector: 'aqp-confirm-dialog',
  standalone: true,
  imports: [MatButtonModule, MatDialogModule, IntroExposedTextDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- Layout container (not focusable, not a heading): carries Material's title padding and ::before spacing, exactly as mat-dialog-title did.
         The focused heading is the h2 inside it, which fits the visible text only. -->
    <div class="mat-mdc-dialog-title mdc-dialog__title confirm-title-box">
      <h2
        id="confirm-dialog-title"
        class="confirm-title"
        tabindex="-1"
        (focus)="onHeadingFocus()"
      >
        <span class="confirm-title-visible" data-intro-visible aria-hidden="true"
          ><span data-intro-font-ref>{{ headingText }}</span></span
        >
        <span [aqpIntroExposedText]="headingText" exposedTextMode="cover" exposedSingleRow></span>
      </h2>
    </div>

    <mat-dialog-content class="confirm-message" [attr.inert]="settling() ? '' : null">
      <p class="confirm-message-text">
        <span class="confirm-message-visible" data-intro-visible data-intro-font-ref aria-hidden="true">{{ data.message }}</span>
        <span [aqpIntroExposedText]="data.message" exposedTextMode="cover" exposedKeepLines></span>
      </p>
    </mat-dialog-content>

    <mat-dialog-actions
      align="end"
      class="confirm-actions"
      [attr.inert]="settling() ? '' : null"
    >
      <button
        mat-stroked-button
        class="confirm-cancel"
        (click)="dialogRef.close(false)"
      >
        {{ data.cancelText ?? 'Cancel' }}
      </button>

      <button
        mat-flat-button
        [color]="data.confirmColor ?? 'warn'"
        (click)="dialogRef.close(true)"
      >
        {{ data.confirmText ?? 'Confirm' }}
      </button>
    </mat-dialog-actions>
  `,
  styles: [
    `
      /* The outer box keeps Material's title look; the h2 inside is only as big as the visible text (no padding, margin or ::before). */
      .confirm-title-box {
        color: var(--text-primary);
      }

      .confirm-title {
        display: inline-block; /* shrink-wraps the visible text; sits on the line shared with the box's ::before, like the text did */
        margin: 0;
        padding: 0;
        font: inherit;
        line-height: 22px; /* the height of the visible text line: the h2 is exactly the text */
        color: inherit;
        font-weight: 600;
        position: relative; /* the group the exposed heading text is laid out in */
      }

      .confirm-title:focus,
      .confirm-title:focus-visible {
        outline: none; /* a programmatic focus target (tabindex -1), not a Tab stop */
      }

      /* The directive centres its single line; justifying it makes the exposed text span the full box. */
      .confirm-title .intro-exposed-text {
        text-align: justify !important;
        text-align-last: justify !important;
      }

      .confirm-message {
        color: var(--text-secondary);
        font-size: 15px;
        line-height: 1.5;
      }

      /* The message used to be the text of the content element itself; the paragraph keeps exactly that look. */
      .confirm-message-text {
        position: relative; /* the group the exposed message is laid out in */
        margin: 0;
      }

      /* The message's visible text is a block (the reference the exposed message wraps against). The HEADING's visible span stays inline: a block
         there would push the heading below Material's title ::before (a 40px inline-block), moving it down and making its box taller. */
      .confirm-message-visible {
        display: block;
      }

      .confirm-actions {
        gap: 8px;
        padding: 8px 24px 16px;
      }

      .confirm-cancel {
        color: var(--text-primary);
        border-color: var(--border-color);
      }
    `
  ]
})
export class ConfirmDialogComponent {
  // ── injects ─────────────────────────────────────────────────────
  readonly data = inject<ConfirmDialogData>(MAT_DIALOG_DATA);
  readonly dialogRef = inject(MatDialogRef<ConfirmDialogComponent, boolean>);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** True while the message and the buttons are `inert` (heading-first exposure); released after the heading has settled. */
  readonly settling = signal(true);

  readonly headingText = this.data.title ?? 'Are you sure?';

  private settleTimer: ReturnType<typeof setTimeout> | null = null;
  private fallbackTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    // Material starts the dialog surface at transform: scale(0.8) (removed with a transition) and the exposed texts are MEASURED in the
    // first render with getBoundingClientRect, which includes transforms. This component takes the scale and the transition off its own
    // surface in the first render hook, before they are measured and before the CDK focuses the heading (see the class comment).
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
      CONFIRM_DIALOG_FALLBACK_MS
    );
    inject(DestroyRef).onDestroy(() => this.clearTimers());
  }

  /** The heading received focus (the CDK does that once, on open): start the settle delay. Only the first focus counts. */
  onHeadingFocus(): void {
    if (!this.settling() || this.settleTimer !== null) return;
    this.settleTimer = setTimeout(
      () => this.release(),
      CONFIRM_DIALOG_SETTLE_MS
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
