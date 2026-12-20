import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  ViewEncapsulation
} from '@angular/core';
import { TitleCasePipe, ViewportScroller } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';

import { formatDuration } from '@shared/utils/format-time';
import { swallow } from '@shared/utils/error-logging';
import {
  InterviewAttemptHistoryEntry,
  InterviewDifficulty,
  InterviewResult
} from '@shared/models';
import { InterviewHistoryService } from '@features/interview/services/interview-history.service';
import { InterviewAnalyticsService } from '@features/interview/services/interview-analytics.service';
import { IntroExposedTextDirective } from '@shared/ui/intro-exposed-text/intro-exposed-text.directive';
import { ThemeToggleComponent } from '@shared/ui/theme-toggle/theme-toggle.component';
import { TopicPerformanceListComponent } from '../../components/topic-performance/topic-performance-list.component';
import { scrollToTopOnEntry } from '@shared/utils/scroll-to-top-on-entry';
import { ScrollDownIndicatorComponent } from '@shared/ui/scroll-down-indicator/scroll-down-indicator.component';
import { InterviewReviewComponent } from '../../components/interview-review/interview-review.component';
import { InterviewSessionReferenceStorage } from '@features/interview/services/interview-session-reference.storage';
import { InterviewApiService } from '@features/interview/services/api/interview-api.service';
import type { InterviewResultViewModel } from '@shared/models/interview/interview-view-models';

/**
 * Read-only historical Interview summary. Reopens the details for ONE past
 * attempt (by id) from the shared InterviewHistoryService — it reconstructs an
 * InterviewResult from the compact stored analytics purely to reuse
 * InterviewAnalyticsService + the Topic Performance presentation.
 *
 * Strictly historical + read-only: no session, no timer, no answer controls, no
 * path back into an active interview.
 *
 * It no longer renders a per-question review. Sanitized v2 history keeps
 * analytics only — the questions, answers, correctness and explanations live on
 * the backend and are shown for the current attempt while its session reference
 * is alive. The page says so rather than implying the review is retained.
 */
@Component({
  selector: 'aqp-interview-history-detail',
  standalone: true,
  imports: [
    TitleCasePipe,
    RouterLink,
    IntroExposedTextDirective,
    ThemeToggleComponent,
    TopicPerformanceListComponent,
    InterviewReviewComponent,
    ScrollDownIndicatorComponent
  ],
  templateUrl: './interview-history-detail.component.html',
  // The readiness stylesheet supplies the Narrator-verified h1 classes used in the template.
  styleUrls: [
    './interview-history-detail.component.scss',
    '../../components/interview-readiness/interview-readiness.component.scss'
  ],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class InterviewHistoryDetailComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly history = inject(InterviewHistoryService);
  private readonly analyticsService = inject(InterviewAnalyticsService);
  private readonly viewport = inject(ViewportScroller);
  private readonly sessionRef = inject(InterviewSessionReferenceStorage);
  private readonly api = inject(InterviewApiService);

  constructor() {
    // Open at the TOP, not at the previous page's scroll offset (forward navigation only). Registered BEFORE the
    // #review deep link below, so that shortcut still scrolls to the answers afterwards.
    scrollToTopOnEntry();

    // Silent on failure by design (see `pastResultLoad`), but still logged for the developer.
    effect(() => {
      if (this.pastResultLoad.status() === 'error') {
        swallow('interview-history-detail#loadPastReview', this.pastResultLoad.error());
      }
    });

    // Deep-link support: arriving with #review (e.g. the "Review Answers"
    // shortcut on a History card) scrolls straight to the answers once rendered.
    afterNextRender(() => {
      if (this.route.snapshot.fragment === 'review' && this.hasReview()) {
        this.viewport.scrollToAnchor('review');
      }
    });
  }

  private readonly params = toSignal(this.route.paramMap, {
    initialValue: null
  });
  readonly id = computed(() => this.params()?.get('id') ?? null);

  // The requested attempt + its lifetime attempt number, or null if not found.
  readonly found = computed(() => {
    const all = this.history.history();
    const id = this.id();
    const index = all.findIndex((e) => e.id === id);
    if (index === -1) return null;
    const entry = all[index];
    // "of M" uses the highest lifetime attempt number (the newest retained entry
    // always holds it), so it stays correct even after older attempts age out.
    const total = all.reduce(
      (m, e, i) => Math.max(m, e.attemptNumber ?? i + 1),
      all.length
    );
    return { entry, number: entry.attemptNumber ?? index + 1, total };
  });

  readonly entry = computed<InterviewAttemptHistoryEntry | null>(
    () => this.found()?.entry ?? null
  );

  // Reconstruct an InterviewResult once — reused for both the analytics pipeline
  // (topic bands, highlights) and the Review Answers summary/topic-name lookup.
  readonly result = computed<InterviewResult | null>(() => {
    const e = this.entry();
    return e ? toResult(e) : null;
  });

  readonly analytics = computed(() => {
    const r = this.result();
    return r ? this.analyticsService.analyze(r) : null;
  });

  /**
   * The FROZEN backend review for this past attempt, fetched on demand.
   *
   * History itself stores no questions, options, correctness or explanations —
   * that answer key is exactly what the backend migration took out of the
   * browser. What history keeps is a durable POINTER (session id + read-only
   * token), so the review can be asked for from the server instead.
   */
  /**
   * The review request, as an `httpResource` (created by the API service, which owns the URL, bearer header, API tag and mapping): it
   * runs as soon as the attempt is known, so the page fills in without the user doing anything.
   *
   * Only the ACTIVE session reference can authorize it, and it lives in sessionStorage. With no matching reference (the tab is gone, or
   * another session is stored) nothing is requested and the attempt is summary-only. Choosing another attempt cancels the request for the
   * previous one, so its late response is never applied and its review is never shown for the new attempt.
   *
   * Silent on failure by design: the attempt's summary is already on screen and still correct, so a missing review degrades to the
   * explanatory note rather than an error banner. It legitimately goes missing when the backend has dropped the session — on the free
   * tier that happens on every restart.
   */
  private readonly pastResultLoad = this.api.resultResource(() => {
    const sessionId = this.entry()?.sessionId;
    if (!sessionId) return undefined;
    const reference = this.sessionRef.read();
    return reference?.sessionId === sessionId
      ? { sessionId, token: reference.sessionToken }
      : undefined;
  });

  readonly pastResult = computed<InterviewResultViewModel | null>(() =>
    this.pastResultLoad.status() === 'resolved' ? (this.pastResultLoad.value() ?? null) : null
  );
  readonly reviewQuestions = computed(() => this.pastResult()?.review ?? []);
  readonly hasReview = computed(() => this.reviewQuestions().length > 0);

  /** Distinguishes "still loading" from "genuinely unavailable" in the view. */
  readonly reviewLoading = computed(() => {
    const status = this.pastResultLoad.status();
    return status === 'loading' || status === 'reloading';
  });

  // Performance context — reuse the shared trends (no independent recalculation).
  readonly trends = this.history.trends;

  // An unretained duration reads as "Not recorded" — never a misleading "0s".
  duration(seconds: number | undefined): string {
    return seconds == null ? $localize`Not recorded` : formatDuration(seconds);
  }

  completionLabel(entry: InterviewAttemptHistoryEntry): string {
    return entry.completionReason === 'time-expired'
      ? $localize`Time expired`
      : $localize`Submitted`;
  }

  /** "July 21, 2026" — locale-formatted, safe fallback. */
  // ── Narrator phrases ────────────────────────────────────────────────────
  // One complete phrase per reading stop, exposed over the visible text (see
  // IntroExposedTextDirective). They say the same thing as the visible text.

  /** Shown instead of the review when this attempt's answers cannot be fetched. */
  unavailableNotePhrase(): string {
    return $localize`Detailed answers are unavailable because the original interview session is no longer accessible. Your interview summary has been preserved.`;
  }

  /** The eyebrow line above the heading. */
  eyebrowPhrase(): string {
    return $localize`Viewing Interview`;
  }

  /** "November 18, 2026, Read only": the date and the read-only marker as one phrase. */
  dateLinePhrase(iso: string): string {
    return $localize`${this.formatDate(iso)}, Read only`;
  }

  /** "Interview number 90": "#" is spoken as "hashtag". */
  headingPhrase(number: number): string {
    return $localize`Interview number ${number}`;
  }

  /** "100 percent, 10 out of 10 correct". */
  scorePhrase(entry: InterviewAttemptHistoryEntry): string {
    return $localize`${entry.percentage} percent, ${entry.score} out of ${entry.totalQuestions} correct`;
  }

  /** "Questions, 10". */
  statPhrase(label: string, value: number | string): string {
    return $localize`${label}, ${value}`;
  }

  /** "Duration, 15 minutes 5 seconds" (not "15m 5s", which is read as letters). */
  durationPhrase(seconds: number | undefined): string {
    return this.statPhrase($localize`Duration`, this.spokenDuration(seconds));
  }

  difficultyPhrase(difficulty: string | undefined): string {
    const value = new TitleCasePipe().transform(difficulty || 'mixed');
    return this.statPhrase($localize`Difficulty`, value);
  }

  private spokenDuration(seconds: number | undefined): string {
    if (seconds == null) return $localize`Not recorded`;
    const total = Math.max(0, Math.floor(seconds));
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const secs = total % 60;
    const parts: string[] = [];
    if (hours > 0)
      parts.push(hours === 1 ? $localize`1 hour` : $localize`${hours} hours`);
    if (minutes > 0) {
      parts.push(
        minutes === 1 ? $localize`1 minute` : $localize`${minutes} minutes`
      );
    }
    if (secs > 0 || parts.length === 0) {
      parts.push(secs === 1 ? $localize`1 second` : $localize`${secs} seconds`);
    }
    return parts.join(' ');
  }

  formatDate(iso: string): string {
    try {
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return iso;
      return d.toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } catch {
      return iso;
    }
  }
}

/**
 * Reconstruct an InterviewResult from a compact history entry, for the topic
 * analytics pipeline only.
 *
 * Sanitized v2 records carry answered/unanswered/incorrect from the BACKEND, so
 * they are used verbatim when present. Migrated v1 records have neither those
 * fields nor a review snapshot to infer them from, so they fall back to
 * treating every question as answered rather than inventing a split.
 */
function toResult(e: InterviewAttemptHistoryEntry): InterviewResult {
  const unanswered = e.unanswered ?? 0;
  const answered = e.answered ?? Math.max(0, e.totalQuestions - unanswered);
  return {
    total: e.totalQuestions,
    answered,
    unanswered,
    correct: e.score,
    incorrect: e.incorrect ?? Math.max(0, answered - e.score),
    percentage: e.percentage,
    timeUsedSeconds: e.timeUsedSeconds ?? e.durationSeconds ?? 0,
    timeRemainingSeconds: 0,
    // A role preset mixes difficulties, so there is no single value to show.
    // 'mixed' is the honest label here, not a substituted difficulty.
    difficulty: (e.configuredDifficulty ?? 'mixed') as InterviewDifficulty,
    topicIds: [...(e.selectedTopicIds ?? [])],
    perTopic: e.topicPerformance.map((t) => ({
      quizId: t.topicId,
      title: t.topicName,
      correct: t.correct,
      total: t.total,
      percentage: t.percentage
    })),
    submittedByExpiry: e.completionReason === 'time-expired',
    focusChanges: e.focusChanges ?? 0
  };
}
