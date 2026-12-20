import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  viewChild
} from '@angular/core';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { BackendInterviewResultService } from '@features/interview/services/backend-interview-result.service';
import { formatDuration } from '@shared/utils/format-time';
import { swallow } from '@shared/utils/error-logging';
import { scrollToTopOnEntry } from '@shared/utils/scroll-to-top-on-entry';
import { IntroExposedTextDirective } from '@shared/ui/intro-exposed-text/intro-exposed-text.directive';
import { InterviewReviewComponent } from '../../components/interview-review/interview-review.component';
import {
  formatReportDate,
  interviewReportTitle,
  reportAssessmentLabel,
  reportDifficulty
} from './interview-report.helpers';

/**
 * Interview Report — a print-friendly record of THIS finalized attempt.
 *
 * It renders only what the existing finalized Results/Review flow already holds
 * (`BackendInterviewResultService.result()`); it adds no endpoint, persists nothing
 * and never sees an unfinished session (the route is behind
 * BackendInterviewResultGuard, which redirects an unfinished or unauthorized
 * session before this component exists).
 *
 * Nothing internal is rendered: no session id, token, question id, source-quiz
 * id or integrity counters. The question review REUSES `aqp-interview-review`
 * (its sanitized HTML / code-snippet path); the report only hides that
 * component's interactive filter toolbar and its duplicate summary (see SCSS).
 *
 * "Print / Save as PDF" is the browser's native print flow. While printing, the
 * document title is swapped for a privacy-safe file-name suggestion and always
 * restored (afterprint, print-media exit, or leaving the page).
 */
@Component({
  selector: 'aqp-interview-report',
  standalone: true,
  imports: [RouterLink, InterviewReviewComponent, IntroExposedTextDirective],
  templateUrl: './interview-report.component.html',
  styleUrls: ['./interview-report.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class InterviewReportComponent {
  private readonly results = inject(BackendInterviewResultService);
  private readonly route = inject(ActivatedRoute);
  private readonly documentTitle = inject(Title);
  private readonly destroyRef = inject(DestroyRef);

  private readonly heading =
    viewChild<ElementRef<HTMLElement>>('reportHeading');

  private readonly routeSessionId =
    this.route.snapshot.paramMap.get('sessionId') ?? '';

  /**
   * The finalized result for THIS route only. The guard has already loaded it; matching
   * the id here means a stale result for a different session can never render under
   * this URL (the guard lets an 'unavailable'/'malformed' load through to the page).
   */
  readonly result = computed(() => {
    const r = this.results.result();
    return r && r.sessionId === this.routeSessionId ? r : null;
  });

  readonly assessmentLabel = computed(() => {
    const r = this.result();
    return r ? reportAssessmentLabel(r.config) : '';
  });
  readonly difficulty = computed(() => {
    const r = this.result();
    return r ? reportDifficulty(r.config) : '';
  });
  readonly completedOn = computed(() => {
    const r = this.result();
    return r ? formatReportDate(r.submittedAtMs) : '';
  });
  readonly completedIso = computed(() => {
    const r = this.result();
    return r ? new Date(r.submittedAtMs).toISOString().slice(0, 10) : '';
  });
  // ── What Narrator reads ─────────────────────────────────────────────
  // Same data as the visible text, in spoken form ("1 out of 3", "30 minutes, 0 seconds").
  readonly labels = {
    topic: $localize`Topic`,
    total: $localize`Total`,
    score: $localize`Score`,
    percentage: $localize`Percentage`,
    correct: $localize`Correct`,
    incorrect: $localize`Incorrect`,
    unanswered: $localize`Unanswered`,
    totalDuration: $localize`Total duration`,
    timeUsed: $localize`Time used`
  };

  /** Kind, difficulty (when there is one) and date, comma-separated: no spoken "·" and no <time>. */
  readonly subtitleSpoken = computed(() =>
    [this.assessmentLabel(), this.difficulty(), this.completedOn()]
      .filter(Boolean)
      .join(', ')
  );

  /** "Correct: 1": one Performance by Topic statistic, label and value together. */
  cellSpoken(label: string, value: string | number): string {
    return label + ': ' + value;
  }

  /** "Score, 1 out of 3". */
  statSpoken(label: string, value: string | number): string {
    return $localize`${label}, ${value}`;
  }

  scoreSpoken(correct: number, total: number): string {
    return $localize`${correct} out of ${total}`;
  }

  /** 754 -> "12 minutes, 34 seconds"; 60 -> "1 minute, 0 seconds"; 5 -> "5 seconds". */
  durationSpoken(totalSeconds: number): string {
    const secs = Math.max(0, Math.round(totalSeconds));
    const m = Math.floor(secs / 60);
    const sec = secs % 60;
    const seconds = sec === 1 ? $localize`1 second` : $localize`${sec} seconds`;
    if (m === 0) return seconds;
    const minutes = m === 1 ? $localize`1 minute` : $localize`${m} minutes`;
    return `${minutes}, ${seconds}`;
  }

  readonly totalDuration = computed(() =>
    formatDuration(this.result()?.durationSeconds ?? 0)
  );
  readonly timeUsed = computed(() =>
    formatDuration(this.result()?.timeUsedSeconds ?? 0)
  );

  /** Title in effect before printing; null when no print title is applied. */
  private originalTitle: string | null = null;

  private readonly onBeforePrint = (): void => this.applyPrintTitle();
  private readonly onAfterPrint = (): void => this.restoreTitle();

  constructor() {
    // Ctrl/Cmd+P and the browser menu print too, not just our button.
    window.addEventListener('beforeprint', this.onBeforePrint);
    window.addEventListener('afterprint', this.onAfterPrint);

    // Fallback for browsers that lack afterprint: leaving print media restores it.
    let mql: MediaQueryList | undefined;
    const onMediaChange = (e: MediaQueryListEvent): void => {
      if (!e.matches) this.restoreTitle();
    };
    try {
      mql =
        typeof window.matchMedia === 'function'
          ? window.matchMedia('print')
          : undefined;
      mql?.addEventListener('change', onMediaChange);
    } catch (err: unknown) {
      swallow('interview-report#matchMedia', err);
    }

    this.destroyRef.onDestroy(() => {
      window.removeEventListener('beforeprint', this.onBeforePrint);
      window.removeEventListener('afterprint', this.onAfterPrint);
      mql?.removeEventListener('change', onMediaChange);
      this.restoreTitle(); // never leave the app titled as the report
    });

    // Route entry: start at the top (a Back/Forward return keeps the browser's own position) and focus the page heading.
    scrollToTopOnEntry();
    afterNextRender(() =>
      this.heading()?.nativeElement.focus({ preventScroll: true })
    );
  }

  /** Opens the browser's native print dialog (Save as PDF is chosen there). */
  print(): void {
    this.applyPrintTitle();
    window.print();
  }

  private applyPrintTitle(): void {
    const r = this.result();
    if (!r || this.originalTitle !== null) return; // nothing to print, or already applied
    this.originalTitle = this.documentTitle.getTitle();
    this.documentTitle.setTitle(
      interviewReportTitle(r.config, r.submittedAtMs)
    );
  }

  private restoreTitle(): void {
    if (this.originalTitle === null) return;
    this.documentTitle.setTitle(this.originalTitle);
    this.originalTitle = null;
  }
}
