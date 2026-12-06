import {
  ChangeDetectionStrategy,
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  HostListener,
  inject,
  Injector,
  OnDestroy,
  OnInit,
  signal,
  viewChild,
  ViewEncapsulation
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';

import { swallow } from '@shared/utils/error-logging';
import { scrollToTopOnEntry } from '@shared/utils/scroll-to-top-on-entry';

import { AssessmentIntegrityService } from '@features/interview/services/assessment-integrity.service';
import { BackendInterviewResultService } from '@features/interview/services/backend-interview-result.service';
import { BackendInterviewSessionService } from '@features/interview/services/backend-interview-session.service';
import { BackendInterviewTimerService } from '@features/interview/services/backend-interview-timer.service';
import { toggleOption } from '@features/interview/services/interview-answer-transitions';
import { AssessmentIntegrityWarningDialogComponent } from '../../../../components/dialogs/assessment-integrity-warning-dialog/assessment-integrity-warning-dialog.component';
import {
  KeyboardShortcutsDialogComponent,
  KeyboardShortcutsDialogData
} from '../../../../components/dialogs/keyboard-shortcuts-dialog/keyboard-shortcuts-dialog.component';

import { InterviewPaginatorComponent } from '../../components/interview-paginator/interview-paginator.component';
import { InterviewOptionsComponent } from '../../components/interview-options/interview-options.component';
import { ThemeToggleComponent } from '../../../../components/theme-toggle/theme-toggle.component';
import { CodeSnippetComponent } from '../../../../components/code-snippet/code-snippet.component';
import { IntroExposedTextDirective } from '../../../../directives/intro-exposed-text.directive';
import { spokenTimeRemaining } from '../../components/interview-submit-dialog/interview-submit-spoken';
import { InterviewSubmitDialogData } from '../../components/interview-submit-dialog/interview-submit-dialog.component';
import { InterviewSubmitConfirmationComponent } from '../../components/interview-submit-dialog/interview-submit-confirmation.component';
import type { InterviewOptionViewModel } from '@shared/models/interview/interview-view-models';

/**
 * Interview session shell — BACKEND-BACKED.
 *
 * The assessment lives on the server. This component renders the hydrated
 * safe view models and owns no generation, no scoring and no answer key: the
 * active question model has `optionId` + `text` only, so correctness cannot
 * leak through the UI even by accident.
 *
 * Hydration happens ONCE, in BackendInterviewSessionGuard, so there is exactly
 * one resume request per navigation. This component never resumes on init —
 * only when the user explicitly retries a backend outage.
 *
 * The countdown is DISPLAY ONLY. The server deadline is authoritative and keeps
 * running while the submit-confirmation dialog is open; pausing the display
 * would let the UI show more time than actually remains.
 */
@Component({
  selector: 'aqp-interview-session',
  standalone: true,
  imports: [
    MatIconModule,
    MatTooltipModule,
    InterviewPaginatorComponent,
    InterviewOptionsComponent,
    ThemeToggleComponent,
    IntroExposedTextDirective,
    CodeSnippetComponent,
    InterviewSubmitConfirmationComponent
  ],
  templateUrl: './interview-session.component.html',
  styleUrls: ['./interview-session.component.scss'],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class InterviewSessionComponent implements OnInit, OnDestroy {
  private readonly session = inject(BackendInterviewSessionService);
  private readonly results = inject(BackendInterviewResultService);
  private readonly timer = inject(BackendInterviewTimerService);
  private readonly integrity = inject(AssessmentIntegrityService);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host = inject(ElementRef<HTMLElement>);

  private readonly shortcutsBtn =
    viewChild<ElementRef<HTMLButtonElement>>('shortcutsBtn');
  /** The question text (the h3 inside the question box): the focus target whenever a question is presented. */
  private readonly questionHeading =
    viewChild<ElementRef<HTMLElement>>('questionHeading');
  private readonly submitConfirm = viewChild(
    InterviewSubmitConfirmationComponent
  );

  // ── session state ─────────────────────────────────────────────────
  readonly questions = this.session.questions;
  readonly currentIndex = this.session.currentIndex;
  readonly total = this.session.questionCount;
  readonly currentQuestion = this.session.currentQuestion;
  readonly status = this.session.status;

  /**
   * CONFIRMED (2026-10-17, traced via real focus/mutation events, not
   * assumed): arriving here from a route whose own focused control
   * triggers the navigation (e.g. the Builder's "View Certificate" link)
   * leaves `document.activeElement` on `document.body` — no `focusin`
   * ever fires on this page, because nothing here claimed focus. Narrator
   * then finishes whatever it had queued for the element that WAS
   * focused on the previous screen (its own focus-announcement for that
   * link), which plays out sounding like it "belongs" to this page,
   * since nothing interrupted it. `aria-live="polite"` on the heading
   * below does NOT fix this — a live-region text change only queues
   * politely behind whatever Narrator is already speaking; it never
   * interrupts it. An explicit DOM focus event does. This moves focus,
   * ONCE, to the QUESTION TEXT (the `tabindex="-1"` h3 in the question box, not a real Tab stop; it used to be the
   * "Angular Assessment" heading above it) the first time a real question renders (starting or resuming an assessment) —
   * giving Narrator a genuine new focus target, and the question itself, to interrupt stale queued speech with.
   * Only once, on entry/resume: in-session navigation is handled separately by focusQuestionAfterRender()
   * (called from onNavigate), so answering, marking for review, the timer, full screen and the theme never move focus.
   */
  private hasFocusedFirstQuestion = false;
  private readonly injector = inject(Injector);
  private readonly focusFirstQuestionEffect = effect(() => {
    if (this.hasFocusedFirstQuestion || !this.currentQuestion()) return;
    const question = this.questionHeading()?.nativeElement;
    if (!question) return;
    this.hasFocusedFirstQuestion = true;
    this.focusQuestion(question);
  });

  /**
   * After an EXPLICIT question change (Next, Previous, a paginator number, the arrow-key shortcuts: all end in
   * onNavigate), move focus to the question text once the new question has rendered, so Narrator announces the question itself
   * and Down Arrow walks on from it through the options and the paginator. afterNextRender (not an immediate focus) so the new
   * question is in the DOM.
   */
  private focusQuestionAfterRender(): void {
    afterNextRender(
      () => {
        const question = this.questionHeading()?.nativeElement;
        if (question) this.focusQuestion(question);
      },
      { injector: this.injector }
    );
  }

  /**
   * Focus the question text WITHOUT scrolling (the page is already at the top: scrollToTopOnEntry on entry, onNavigate's
   * scroll on a change). The question element is the same node for every question, so when it already has focus (an arrow-key
   * shortcut pressed twice) a plain focus() would be a no-op and Narrator would hear nothing for the new question: blur first
   * so that a real focus event is always delivered.
   */
  private focusQuestion(question: HTMLElement): void {
    if (document.activeElement === question) question.blur();
    question.focus({ preventScroll: true });
  }
  /** Which message the retry card shows: service unreachable vs. status unconfirmed. */
  readonly errorReason = this.session.errorReason;
  readonly retrying = signal(false);

  readonly questionText = computed(
    () => this.currentQuestion()?.questionText ?? ''
  );
  readonly currentOptions = computed<readonly InterviewOptionViewModel[]>(
    () => this.currentQuestion()?.options ?? []
  );
  /** Explicit server type — the ONLY multi-select signal. */
  readonly questionType = computed(
    () => this.currentQuestion()?.type ?? 'single'
  );

  /** Option highlighting follows the OPTIMISTIC selection so clicks feel instant. */
  readonly selectedIds = computed<readonly number[]>(() => {
    const questionId = this.currentQuestion()?.questionId;
    return questionId ? this.session.selectionFor(questionId) : [];
  });

  /**
   * Paginator markers follow CONFIRMED server answers, so a failed save never
   * leaves a question looking answered.
   */
  readonly answeredIndices = computed<ReadonlySet<number>>(() => {
    const confirmed = this.session.confirmedAnswers();
    const marked = new Set<number>();
    this.questions().forEach((question, index) => {
      if ((confirmed.get(question.questionId)?.length ?? 0) > 0)
        marked.add(index);
    });
    return marked;
  });

  readonly answeredCount = computed(() => this.answeredIndices().size);

  /**
   * Paginator markers follow CONFIRMED server marks — same durability contract
   * as `answeredIndices` — DISTINCT from it: a question can be marked,
   * answered, both, or neither, and marking never touches the answer map.
   */
  readonly markedIndices = computed<ReadonlySet<number>>(() => {
    const confirmed = this.session.confirmedFlagged();
    const marked = new Set<number>();
    this.questions().forEach((question, index) => {
      if (confirmed.has(question.questionId)) marked.add(index);
    });
    return marked;
  });

  readonly markedCount = computed(() => this.markedIndices().size);

  /** Displayed (optimistic-aware) state for the current question's toggle. */
  readonly isCurrentMarked = computed(() => {
    const questionId = this.currentQuestion()?.questionId;
    return !!questionId && this.session.isFlagged(questionId);
  });

  // ── save / navigation gating ──────────────────────────────────────
  readonly isSavingCurrent = computed(() => {
    const questionId = this.currentQuestion()?.questionId;
    return !!questionId && this.session.isQuestionSaving(questionId);
  });

  readonly hasFailedCurrent = computed(() => {
    const questionId = this.currentQuestion()?.questionId;
    return !!questionId && this.session.hasFailedSave(questionId);
  });

  /**
   * ONE gate for every navigation path — Prev, Next, paginator pages, keyboard
   * and submit. Leaving a question with an unaccepted answer would strand it.
   */
  readonly navigationBlocked = computed(
    () =>
      this.isSavingCurrent() || this.hasFailedCurrent() || this.isFinalizing()
  );

  readonly inputsLocked = computed(
    () =>
      this.isFinalizing() ||
      this.status() === 'submitted' ||
      this.status() === 'expired'
  );

  // ── integrity + timer ─────────────────────────────────────────────
  readonly focusChanges = this.integrity.focusLossCount;
  readonly fullscreenSupported = this.integrity.fullscreenSupported();
  readonly isFullscreen = this.integrity.isFullscreen;
  private warningOpen = false;

  readonly timeRemaining = this.timer.formatted;
  readonly isLowTime = this.timer.isLowTime;

  readonly isLastQuestion = computed(
    () => this.total() > 0 && this.currentIndex() === this.total() - 1
  );

  // ── submission ────────────────────────────────────────────────────
  private readonly _finalizing = signal(false);
  readonly isFinalizing = this._finalizing.asReadonly();
  /** Data for the open Submit Assessment confirmation; null when it is closed. */
  readonly submitDialogData = signal<InterviewSubmitDialogData | null>(null);
  private submitStarted = false;
  private destroyed = false;
  readonly submitError = signal<string | null>(null);

  constructor() {
    // Open at the top (a Back/Forward return keeps the browser's own position), like every other routed page.
    scrollToTopOnEntry();
    // Expiry → submit ONCE. Wired before the timer starts so it can never be missed.
    this.timer.expired$
      .pipe(takeUntilDestroyed())
      .subscribe(() => void this.handleExpiry());

    this.integrity.warningOnReturn$
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.openIntegrityWarning());
  }

  ngOnInit(): void {
    // The guard already hydrated (or failed). Never resume again here.
    //
    // A finished session (submitted / expired) never gets this far: the guard
    // confirms it through the result endpoint and redirects first, so this runs
    // only over `active` or the `error` retry state. That invariant is pinned by
    // interview-session-lifecycle.spec.ts, which fails if a route change ever
    // lets one through.
    this.startDisplayTimer();

    // Integrity was reset once at session creation; a refresh restores the
    // count from its own key, so it is deliberately NOT reset here.
    this.integrity.activate(this.destroyRef);
    if (this.integrity.warningPending()) this.openIntegrityWarning();
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.timer.stop();
    // The session is NOT cleared on leave: the backend owns it and the minimal
    // reference must survive so the user can resume or load their result.
    this.integrity.reset();
  }

  private startDisplayTimer(): void {
    if (this.status() !== 'active') return;
    // Anchored to the server's own remaining time — never a full restart.
    this.timer.syncFromServer(
      this.session.serverRemainingSeconds(),
      this.session.durationSeconds(),
      this.session.serverRemainingReceivedAtMs() // anchors to when the server said it, not to when this runs
    );
  }

  /**
   * Retry after a backend outage. The reference was deliberately preserved.
   *
   * The answer may now be "this session is already over" (submitted, or past
   * its deadline and never finalized). That is confirmed through the same
   * authenticated result lookup the route guard uses before anything navigates;
   * an unconfirmed finish leaves the retry card in place. Every path ends with
   * `retrying` cleared, and nothing runs after the component is destroyed.
   */
  async retryResume(): Promise<void> {
    if (this.retrying()) return;
    this.retrying.set(true);
    try {
      const outcome = await this.session.resumeFromStoredReference();
      if (this.destroyed) return;

      switch (outcome.kind) {
        case 'active':
          this.startDisplayTimer();
          break;
        case 'submitted':
        case 'expired': {
          const verdict = await this.results.confirmFinished();
          if (this.destroyed) return;
          if (verdict.kind === 'results') {
            await this.router.navigate([
              '/interview/results',
              verdict.sessionId
            ]);
          } else if (verdict.kind === 'builder') {
            await this.router.navigate(['/interview']);
          }
          break; // unresolved: the retry card stays, and can be tried again
        }
        case 'unauthorized':
        case 'none':
          await this.router.navigate(['/interview']);
          break;
        // 'unavailable': status is 'error' — the retry card is already showing
      }
    } finally {
      this.retrying.set(false);
    }
  }

  // ── answers ───────────────────────────────────────────────────────

  /** Receives the COMPLETE next selection from the options component. */
  async onSelectionChange(optionIds: number[]): Promise<void> {
    const question = this.currentQuestion();
    if (!question || this.inputsLocked()) return;
    await this.session.updateAnswer(question.questionId, optionIds);
  }

  /**
   * Resend the selection whose save failed.
   *
   * The intent comes from the service, NOT from `selectedIds()` — after a
   * failure the display shows the confirmed server answer again, so reading the
   * screen would resend the wrong value.
   */
  async retrySave(): Promise<void> {
    const question = this.currentQuestion();
    if (!question) return;
    await this.session.retryFailedSave(question.questionId);
  }

  // ── Mark for Review ───────────────────────────────────────────────

  /**
   * Toggle the current question's Mark-for-Review flag. Gated ONLY on
   * `inputsLocked()` — deliberately NOT on `navigationBlocked()`, since a
   * pending or failed ANSWER save must never block marking: the two are
   * independent state machines, and marking never touches the answer.
   */
  async toggleMarkForReview(): Promise<void> {
    const question = this.currentQuestion();
    if (!question || this.inputsLocked()) return;
    await this.session.setFlagged(question.questionId, !this.isCurrentMarked());
  }

  // ── navigation ────────────────────────────────────────────────────

  onNavigate(index: number): void {
    if (this.navigationBlocked()) return;
    const changed = index !== this.currentIndex();
    this.session.setCurrentIndex(index); // also persists v2 currentIndex
    if (changed) this.focusQuestionAfterRender();
    try {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      swallow('interview-session#onNavigate', err);
    }
  }

  /**
   * ← / → mirror the paginator, routed through onNavigate() so there is one
   * navigation path. Guards, in order: an open dialog owns the keyboard; form
   * controls keep native arrow behaviour (that is how a keyboard user picks a
   * radio); modifier combos belong to the browser.
   */
  @HostListener('window:keydown', ['$event'])
  onGlobalKey(event: KeyboardEvent): void {
    if (event.defaultPrevented) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey)
      return;
    if (this.dialog.openDialogs.length > 0 || this.submitDialogData() !== null)
      return;

    const target = event.target as HTMLElement | null;
    const tag = target?.tagName;
    if (
      tag === 'INPUT' ||
      tag === 'TEXTAREA' ||
      tag === 'SELECT' ||
      target?.isContentEditable
    )
      return;

    // Same gate as every other navigation path.
    if (this.navigationBlocked()) return;

    const index = this.currentIndex();

    if (event.key === 'ArrowLeft') {
      if (index <= 0) return;
      event.preventDefault();
      this.onNavigate(index - 1);
      return;
    }

    if (index >= this.total() - 1) return;
    event.preventDefault();
    this.onNavigate(index + 1);
  }

  // ── submission ────────────────────────────────────────────────────

  /**
   * Manual submit. The countdown deliberately CONTINUES while the dialog is
   * open — the server deadline does not pause, so neither may the display.
   */
  onShowResults(): void {
    if (this.status() !== 'active' || this.navigationBlocked()) return;

    if (this.submitDialogData() !== null) return;
    const answered = this.answeredCount();
    const snapshot: InterviewSubmitDialogData = {
      answered,
      unanswered: Math.max(0, this.total() - answered),
      timeRemaining: this.timeRemaining(),
      markedCount: this.markedCount()
    };
    this.submitDialogData.set(snapshot);
    this.submitConfirm()?.open(snapshot);
  }

  onSubmitDialogClosed(confirmed: boolean): void {
    this.submitDialogData.set(null);
    // An expiry that closed the dialog has already started its own submit.
    if (confirmed && !this.submitStarted) void this.submit();
  }

  /** Timer hit zero: close any dialog, lock, and submit exactly once. */
  private async handleExpiry(): Promise<void> {
    this.submitDialogData.set(null);
    this.submitConfirm()?.dismiss(); // closes it without reporting; this path submits below
    await this.submit();
  }

  /**
   * Finalize on the backend. Pending saves settle first so the server scores
   * what the user actually chose; `submittedByExpiry` is never sent — the
   * backend decides that from its own clock.
   */
  private async submit(): Promise<void> {
    if (this.submitStarted) return; // suppress duplicates in the UI
    this.submitStarted = true;
    this._finalizing.set(true);
    this.submitError.set(null);

    try {
      // The countdown keeps running while the request is pending (the server deadline does not wait for us), so a failed
      // submission leaves the display live, retry possible and expiry still able to fire. It stops only once the backend has
      // CONFIRMED the submission, right before leaving for the results page, and nothing restarts it afterwards.
      await this.session.submit();
      this.timer.stop();
      await this.router.navigate([
        '/interview/results',
        this.session.sessionId()
      ]);
    } catch {
      // Backend unavailable → stay locked, keep the reference, offer a retry.
      this.submitStarted = false;
      this._finalizing.set(false);
      this.submitError.set(
        $localize`Could not submit your assessment. Please try again.`
      );
    }
  }

  async retrySubmit(): Promise<void> {
    await this.submit();
  }

  // ── integrity / dialogs ───────────────────────────────────────────

  private openIntegrityWarning(): void {
    if (this.warningOpen) return;
    this.warningOpen = true;
    const ref = this.dialog.open(AssessmentIntegrityWarningDialogComponent, {
      width: '360px',
      panelClass: 'themed-confirm-dialog',
      // Narrator: the CDK focuses the dialog heading (tabindex -1) instead of the container; see AssessmentIntegrityWarningDialogComponent.
      autoFocus: 'first-heading',
      restoreFocus: true
    });
    ref.afterClosed().subscribe(() => {
      this.warningOpen = false;
      this.integrity.acknowledgeWarning();
    });
  }

  openKeyboardShortcuts(): void {
    const ref = this.dialog.open(KeyboardShortcutsDialogComponent, {
      panelClass: 'keyboard-shortcuts-dialog',
      width: '90vw',
      maxWidth: '460px',
      // Narrator: the CDK focuses the dialog's heading (tabindex -1) instead of the container, and the dialog is named by that
      // heading only. The subtitle is NOT also wired as aria-describedby, which made Narrator announce it a second time as a
      // description; it is read in reading order after the heading instead. See KeyboardShortcutsDialogComponent.
      autoFocus: 'first-heading',
      restoreFocus: true,
      ariaLabelledBy: 'ksd-title',
      ariaModal: true,
      data: { mode: 'interview' } as KeyboardShortcutsDialogData
    });

    ref
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.shortcutsBtn()?.nativeElement?.focus());
  }

  /** One toggle for the toolbar button; its state follows `isFullscreen` (kept in sync by fullscreenchange, incl. Esc / F11). */
  toggleFullscreen(): void {
    if (this.isFullscreen()) this.exitFullscreen();
    else this.enterFullscreen();
  }

  /** The button's exit is intentional, so the service does not count it; Esc / F11 / the browser leaving still are (see the service). */
  exitFullscreen(): void {
    this.integrity
      .exitFullscreen()
      .catch((err) => swallow('interview-session#exitFullscreen', err));
  }

  // ── Narrator text (see the template): the timer is a named image; Question X of Y and Focus changes are exposed-text groups ──
  /** The timer's accessible name: "Time Remaining: 14 minutes and 10 seconds" (visible text stays MM:SS). */
  readonly timerAccessibleLabel = computed(
    () =>
      $localize`Time Remaining: ${spokenTimeRemaining(this.timeRemaining())}`
  );
  /** "Question 2 of 10". */
  readonly progressSpoken = computed(
    () => $localize`Question ${this.currentIndex() + 1} of ${this.total()}`
  );
  /** "Focus changes recorded: 3". */
  readonly focusSpoken = computed(
    () => $localize`Focus changes recorded: ${this.focusChanges()}`
  );

  readonly fullscreenTooltip = computed(() =>
    this.isFullscreen()
      ? $localize`Exit full screen`
      : $localize`Enter full screen`
  );

  enterFullscreen(): void {
    const el = document.documentElement ?? this.host.nativeElement;
    this.integrity
      .enterFullscreen(el)
      .catch((err) => swallow('interview-session#enterFullscreen', err));
  }

  /** Scoped copy deterrents — bound only to the assessment content box. */
  blockCopy(event: Event): void {
    event.preventDefault();
  }

  async backToBuilder(): Promise<void> {
    await this.router.navigate(['/interview']);
  }
}
