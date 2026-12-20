import {
  ApplicationRef,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  OnDestroy,
  afterNextRender,
  inject,
  output,
  signal,
  viewChild
} from '@angular/core';

import { IntroExposedTextDirective } from '@shared/ui/intro-exposed-text/intro-exposed-text.directive';
import type { InterviewSubmitDialogData } from './interview-submit-dialog.component';
import { spokenTimeRemaining } from './interview-submit-spoken';

/**
 * How long the statistics, the message and the buttons stay out of the accessibility tree after the heading has been focused
 * (see InterviewSubmitConfirmationComponent.settling).
 */
export const SUBMIT_DIALOG_SETTLE_MS = 500;

/**
 * Submit Assessment confirmation for Interview Mode, built with the mechanics of the W3C ARIA Authoring Practices modal
 * dialog example (a plain div with role="dialog" and aria-modal="true", NOT a native <dialog>, Material or the CDK):
 *
 *  - a backdrop wrapper and two focus sentinels around the dialog; a document-level capture-phase focus listener keeps
 *    focus inside while it is open; Escape is handled on keyup; there is no inert and no aria-hidden;
 *  - opening is two phases: (1) expose the dialog (remove inert, show it, hide the background); (2) in the next render hook call
 *    focus() ONCE on the heading (the exposed-text h2, tabindex -1);
 *  - the dialog is named by its heading (aria-labelledby), which is the first item inside the content container;
 *  - the heading uses the Interview Readiness exposed-text structure; the three statistics are role="group" rows exposing
 *    ONE text node each (Answered and Unanswered in `cover` mode, Time remaining in `justify` mode); the visible time stays
 *    MM:SS while the spoken time is "14 minutes and 10 seconds";
 *  - the dialog is mounted for the whole session and fitted while closed (opacity 0 and `inert`: laid out, but not visible, not
 *    focusable and out of the accessibility tree; opening only removes `inert`, so its nodes already exist), so the exposed text
 *    exists before it is opened;
 *  - while it is open the background is hidden from assistive technology with aria-hidden (as the CDK and Material dialogs do), so
 *    Narrator's reading position enters the dialog; a W3C-style dialog without that left the reading position in the page.
 *
 * `closed` reports the result exactly once per opening: true = submit, false = continue / Escape. dismiss() closes without
 * reporting (timer expiry owns the submit then).
 *
 * HEADING-FIRST EXPOSURE (the fix for the Windows Narrator problem; verified manually with Narrator in Chrome, 2026-12-06):
 * with everything exposed at once, Narrator focused and announced the heading but its reading position then moved on to the first
 * statistic row. About 25 variants of the heading element, its role, its name and the focus mechanism did not change that. What
 * did: while the dialog opens, ONLY the heading is in the accessibility tree. Everything after it (statistics, marked note,
 * message, buttons) is `inert` (see `settling`): laid out and painted exactly as before, but not focusable and not exposed, so the
 * heading is announced and holds Narrator's position with nothing behind it to move to. SUBMIT_DIALOG_SETTLE_MS (500 ms) after the
 * focus() call the rest is released and Down Arrow walks each following element individually.
 *
 * Limitations of the 500 ms delay: it is empirical (there is no event that says Narrator has finished), so a very slow screen
 * reader or machine could in theory still move on; the statistics are not readable and the buttons not clickable for the first half
 * second (Escape still works); timers in a background tab can fire late, which only delays the release; browsers without `inert`
 * simply expose everything at once (the previous behaviour). Verified with Narrator in Chrome only; other screen readers see the
 * rest of the dialog half a second late. The delay is cancelled when the dialog closes, is dismissed (timer expiry) or is
 * destroyed, and a pending one can never release a later opening. Background and rationale: docs/accessibility/dialog-heading-first-exposure.md.
 */
@Component({
  selector: 'aqp-interview-submit-confirmation',
  standalone: true,
  imports: [IntroExposedTextDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  styles: [
    `
      .isc-backdrop {
        visibility: hidden; /* kept laid out so the card inside it is fitted while closed */
        pointer-events: none;
        position: fixed;
        inset: 0;
        z-index: 1000;
        overflow-y: auto;
        background: rgba(0, 0, 0, 0.32);
      }
      .isc-backdrop.active {
        visibility: visible;
        pointer-events: auto;
      }
      /* Closed: laid out (so the exposed text is fitted in advance) but not rendered and not in the accessibility tree. */
      .isc-card {
        visibility: visible; /* the backdrop is visibility:hidden while closed; the card's closed state is opacity 0 + inert instead */
        position: fixed;
        z-index: 1001;
        left: max(8px, calc(50vw - 220px));
        top: max(8px, calc(50vh - 190px));
        width: 440px;
        max-width: calc(100vw - 16px);
        max-height: calc(100vh - 16px);
        box-sizing: border-box;
        overflow: auto;
        padding: 10px 24px 0;
        background: var(--bg-card, #fff);
        color: var(--text-primary, #212121);
        border: 1px solid var(--border-card, #000);
        border-radius: 12px;
        font-family: Roboto, 'Helvetica Neue', sans-serif;
        font-size: 16px;
        line-height: 24px;
        letter-spacing: 0.03125em;
      }
      .isc-card.closed {
        opacity: 0;
        pointer-events: none;
      }
      .isc-sentinel {
        position: fixed;
        top: 0;
        left: 0;
        width: 1px;
        height: 1px;
        outline: none;
      }
      .isc-card h2 {
        margin: 0 0 17px;
        font-size: 20px;
        line-height: 32px;
        font-weight: 500;
        letter-spacing: 0.0125em;
      }
      .isc-card h2:focus {
        outline: none;
      }
      /* The directive centres its line, which left the exposed text a few pixels short of the visible text; justifying the
         single line makes it span the full box (same fix as the other verified components). */
      .isc-card h2 .intro-exposed-text {
        text-align: justify !important;
        text-align-last: justify !important;
      }
      .submit-summary {
        display: flex;
        flex-direction: column;
        gap: 8px;
        margin: 4px 0 0;
        min-width: 240px;
      }
      .submit-summary > div {
        position: relative; /* the group the exposed Narrator text is laid out in */
        box-sizing: border-box;
        padding: 8px 12px;
        border-radius: 8px;
        background: rgba(63, 81, 181, 0.07);
      }
      :host-context([data-theme='dark']) .submit-summary > div {
        background: rgba(255, 255, 255, 0.07);
      }
      .submit-row-visible {
        display: flex;
        justify-content: space-between;
        gap: 24px;
      }
      /* The exposed text spans the full width of its box so Narrator's rectangle matches the visible row. */
      .submit-summary .intro-exposed-text {
        text-align: justify !important;
        text-align-last: justify !important;
        text-justify: inter-character;
      }
      .submit-summary dt {
        color: var(--text-primary, #212121);
      }
      .submit-summary dd {
        margin: 0;
        font-weight: 700;
        font-variant-numeric: tabular-nums;
      }
      .submit-marked-notice {
        margin: 12px 0 0;
        padding-top: 10px;
        border-top: 1px solid rgba(128, 128, 128, 0.35);
        font-size: 13px;
        color: var(--text-primary, #212121);
      }
      .isc-message {
        margin: 16px 0 0;
        font-size: 13px;
        line-height: 20px;
        letter-spacing: normal;
        color: #5f6368; /* secondary text, 6.0:1 on white */
      }
      :host-context([data-theme='dark']) .isc-message {
        color: #c5c8d1; /* 6.5:1 on the dark card */
      }
      .isc-actions {
        display: flex;
        flex-wrap: nowrap; /* side by side: Continue (left) and Submit (right), equal width */
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        box-sizing: border-box;
        min-height: 52px;
        margin: 12px -24px 0;
        padding: 8px;
      }
      .isc-actions button {
        flex: 1 1 0;
        min-width: 0;
        height: 36px;
        padding: 0 16px;
        border: 0;
        border-radius: 4px;
        font: inherit;
        font-size: 14px;
        font-weight: 500;
        letter-spacing: 0.0892857143em;
        cursor: pointer;
      }
      /* Narrow screens: stack, Continue first, each button full width. */
      @media (max-width: 479px) {
        .isc-actions {
          flex-direction: column;
          align-items: stretch;
        }
        .isc-actions button {
          flex: 0 0 auto; /* keep the 36px height in a column */
        }
      }
      .isc-continue {
        font-size: 13px !important;
        background: transparent;
        color: #3f51b5;
        border: 1px solid #3f51b5 !important;
      }
      :host-context([data-theme='dark']) .isc-continue {
        color: #c5cae9;
        border-color: #9fa8da !important;
      }
      .isc-submit {
        background: rgb(63, 81, 181);
        color: #fff;
      }
      .isc-actions button:focus-visible {
        outline: 2px solid #3f51b5;
        outline-offset: 2px;
      }
      :host-context([data-theme='dark']) .isc-actions button:focus-visible {
        outline-color: #9fa8da;
      }
    `
  ],
  template: `
    <div #backdrop class="isc-backdrop">
      <div #preSentinel class="isc-sentinel"></div>
      <div
        #card
        class="isc-card closed"
        inert
        role="dialog"
        aria-modal="true"
        aria-labelledby="submit-dialog-title"
      >
        <div id="submit-dialog-content">
          <h2 #heading id="submit-dialog-title" tabindex="-1" style="position: relative; width: fit-content">
            <span class="readiness__visible" data-intro-visible aria-hidden="true"><span data-intro-font-ref i18n>Submit Assessment?</span></span>
            <span [aqpIntroExposedText]="headingText" exposedTextMode="cover" exposedSingleRow></span>
          </h2>
          <!-- NARRATOR: each statistic is ONE group (label + value) exposing ONE text node, so it is one Down Arrow stop with
               one rectangle. The visible label and value are hidden from AT; the dl is role="none" so no list positions are
               announced. -->
          <dl class="submit-summary" role="none" [attr.inert]="settling() ? '' : null">
            <div role="group">
              <span class="submit-row-visible" data-intro-visible aria-hidden="true">
                <dt data-intro-font-ref i18n>Answered</dt>
                <dd>{{ data().answered }}</dd>
              </span>
              <span
                [aqpIntroExposedText]="spoken(labels.answered, data().answered)"
                exposedTextMode="cover"
                exposedTextBox="group"
                exposedSingleRow
              ></span>
            </div>
            <div role="group">
              <span class="submit-row-visible" data-intro-visible aria-hidden="true">
                <dt data-intro-font-ref i18n>Unanswered</dt>
                <dd>{{ data().unanswered }}</dd>
              </span>
              <span
                [aqpIntroExposedText]="spoken(labels.unanswered, data().unanswered)"
                exposedTextMode="cover"
                exposedTextBox="group"
                exposedSingleRow
              ></span>
            </div>
            <div role="group">
              <span class="submit-row-visible" data-intro-visible aria-hidden="true">
                <dt data-intro-font-ref i18n>Time remaining</dt>
                <dd>{{ data().timeRemaining }}</dd>
              </span>
              <span
                [aqpIntroExposedText]="spoken(labels.timeRemaining, timeSpoken(data().timeRemaining))"
                exposedTextMode="justify"
                exposedTextBox="group"
                exposedSingleRow
              ></span>
            </div>
          </dl>
          @if (data().markedCount > 0) {
            <p class="submit-marked-notice" role="note" [attr.inert]="settling() ? '' : null" i18n>You still have {{ data().markedCount }} question(s) marked for review.</p>
          }
          <p class="isc-message" [attr.inert]="settling() ? '' : null" i18n>Are you sure you want to submit your assessment? You cannot change your answers after submitting.</p>
        </div>
        <div class="isc-actions" [attr.inert]="settling() ? '' : null">
          <button type="button" class="isc-continue" (click)="finish(false)" i18n>Continue Assessment</button>
          <button type="button" class="isc-submit" (click)="finish(true)" i18n>Submit Assessment</button>
        </div>
      </div>
      <div #postSentinel class="isc-sentinel"></div>
    </div>
  `
})
export class InterviewSubmitConfirmationComponent implements OnDestroy {
  /** true = submit, false = continue the assessment (button, Escape). Emitted exactly once per opening. */
  readonly closed = output<boolean>();

  /** Snapshot of the statistics, replaced each time the dialog is opened. */
  readonly data = signal<InterviewSubmitDialogData>({
    answered: 0,
    unanswered: 0,
    timeRemaining: '00:00',
    markedCount: 0
  });

  /**
   * Heading-first exposure (Narrator experiment, 2026-12-06). While true, everything after the heading (statistics, notice,
   * message, buttons) is `inert`: still laid out and painted exactly as before, but not focusable and not in the accessibility
   * tree, so the heading is the ONLY thing in the dialog when it is focused and announced. It is released SUBMIT_DIALOG_SETTLE_MS
   * after the focus call, so Down Arrow then walks each following element individually. Closed state is also settling.
   */
  readonly settling = signal(true);
  private settleTimer: ReturnType<typeof setTimeout> | null = null;

  readonly headingText = $localize`Submit Assessment?`;
  readonly labels = {
    answered: $localize`Answered`,
    unanswered: $localize`Unanswered`,
    timeRemaining: $localize`Time remaining`
  };

  private readonly backdrop =
    viewChild.required<ElementRef<HTMLElement>>('backdrop');
  private readonly card = viewChild.required<ElementRef<HTMLElement>>('card');
  private readonly heading =
    viewChild.required<ElementRef<HTMLElement>>('heading');
  private readonly preSentinel =
    viewChild.required<ElementRef<HTMLElement>>('preSentinel');
  private readonly postSentinel =
    viewChild.required<ElementRef<HTMLElement>>('postSentinel');
  private readonly appRef = inject(ApplicationRef);
  private readonly injector = inject(Injector);

  private isOpen = false;
  /** Background elements this dialog hid from assistive technology, with their previous aria-hidden value. */
  private readonly hiddenBackground: {
    el: HTMLElement;
    prev: string | null;
  }[] = [];
  private opener: HTMLElement | null = null;
  private lastFocus: Element | null = null;

  /**
   * Show the confirmation with a snapshot of the statistics. The snapshot is rendered and the exposed text fitted
   * synchronously first (ApplicationRef.tick()), then the dialog is revealed and the heading focused in the same task.
   */
  open(snapshot: InterviewSubmitDialogData): void {
    if (this.isOpen) return;
    this.isOpen = true;
    this.opener = document.activeElement as HTMLElement | null;
    this.clearSettleTimer();
    this.settling.set(true); // heading only, until it has been focused and announced
    this.data.set(snapshot);
    this.appRef.tick();

    this.hideBackground();
    this.backdrop().nativeElement.classList.add('active');
    this.preSentinel().nativeElement.tabIndex = 0;
    this.postSentinel().nativeElement.tabIndex = 0;
    document.addEventListener('focus', this.trapFocus, true);
    document.addEventListener('keyup', this.onKeyUp);
    this.card().nativeElement.removeAttribute('inert'); // the (already laid-out, already fitted) subtree becomes accessible
    this.card().nativeElement.classList.remove('closed'); // and visible
    // Phase 2: the ONE focus call, in the render hook after the accessibility-tree exposure above (not in the same task), on the exposed-text h2.
    afterNextRender(
      () => {
        if (!this.isOpen) return; // dismissed before the hook ran
        this.heading().nativeElement.focus();
        this.lastFocus = document.activeElement;
        // The rest of the dialog joins the accessibility tree once the heading's focus has settled.
        this.settleTimer = setTimeout(() => {
          this.settleTimer = null;
          if (this.isOpen) this.settling.set(false);
        }, SUBMIT_DIALOG_SETTLE_MS);
      },
      { injector: this.injector }
    );
  }

  /** Close without reporting a result (timer expiry: the owner is already submitting). */
  dismiss(): void {
    this.hide(false);
  }

  /** Continue / Submit button. */
  finish(confirmed: boolean): void {
    if (!this.isOpen) return;
    this.hide(true);
    this.closed.emit(confirmed);
  }

  private hide(restoreFocus: boolean): void {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.clearSettleTimer();
    this.settling.set(true);
    document.removeEventListener('focus', this.trapFocus, true);
    document.removeEventListener('keyup', this.onKeyUp);
    this.preSentinel().nativeElement.removeAttribute('tabindex');
    this.postSentinel().nativeElement.removeAttribute('tabindex');
    this.card().nativeElement.setAttribute('inert', '');
    this.card().nativeElement.classList.add('closed');
    this.backdrop().nativeElement.classList.remove('active');
    this.restoreBackground();
    if (restoreFocus || this.opener) this.opener?.focus?.();
    this.opener = null;
  }

  /**
   * What the CDK Dialog and Material Dialog do on open: everything outside the dialog is hidden from assistive technology
   * (aria-hidden="true" on the siblings along the path to the page root, never on the dialog's own path), so a screen reader's
   * reading position moves into the dialog instead of staying in the page behind it. Previous values are restored on close.
   */
  private hideBackground(): void {
    const host = this.card().nativeElement.closest(
      'aqp-interview-submit-confirmation'
    ) as HTMLElement | null;
    for (
      let node: HTMLElement | null = host;
      node && node !== document.body;
      node = node.parentElement
    ) {
      for (const sibling of Array.from(
        node.parentElement?.children ?? []
      ) as HTMLElement[]) {
        if (sibling === node || sibling.tagName === 'SCRIPT') continue;
        this.hiddenBackground.push({
          el: sibling,
          prev: sibling.getAttribute('aria-hidden')
        });
        sibling.setAttribute('aria-hidden', 'true');
      }
    }
  }

  private restoreBackground(): void {
    for (const { el, prev } of this.hiddenBackground) {
      if (prev === null) el.removeAttribute('aria-hidden');
      else el.setAttribute('aria-hidden', prev);
    }
    this.hiddenBackground.length = 0;
  }

  /** Escape (keyup), as in the W3C example. */
  private readonly onKeyUp = (event: KeyboardEvent): void => {
    if (event.key === 'Escape' && this.isOpen) this.finish(false);
  };

  /** W3C focus trap: when focus lands outside the dialog (a sentinel, or anything else), bring it back inside. */
  private readonly trapFocus = (event: FocusEvent): void => {
    const card = this.card().nativeElement;
    if (card.contains(event.target as Node)) {
      this.lastFocus = event.target as Element;
      return;
    }
    const focusables = Array.from(
      card.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea'
      )
    );
    const first = focusables[0];
    first?.focus();
    if (this.lastFocus === document.activeElement)
      focusables[focusables.length - 1]?.focus();
    this.lastFocus = document.activeElement;
  };

  /** "Answered, 5". */
  spoken(label: string, value: string | number): string {
    return $localize`${label}, ${value}`;
  }

  /** "14:10" -> "14 minutes and 10 seconds". */
  timeSpoken(value: string): string {
    return spokenTimeRemaining(value);
  }

  private clearSettleTimer(): void {
    if (this.settleTimer !== null) clearTimeout(this.settleTimer);
    this.settleTimer = null;
  }

  ngOnDestroy(): void {
    this.clearSettleTimer();
    this.restoreBackground();
    document.removeEventListener('focus', this.trapFocus, true);
    document.removeEventListener('keyup', this.onKeyUp);
  }
}
