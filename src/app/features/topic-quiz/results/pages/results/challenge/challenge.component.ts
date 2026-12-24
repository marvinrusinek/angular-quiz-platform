import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  Signal
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { ActivatedRoute } from '@angular/router';

import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

import { QuizMetadata } from '@shared/models';
import { emailShareHref, X_LOGO_PATH, xShareHref } from '@shared/utils/share-links';

import { TopicQuizMetadataService } from '@core/api/topic-quiz-metadata.service';
import { QuizService } from '@features/topic-quiz/session/data/quiz.service';
import { TimerService } from '@features/topic-quiz/session/services/timer/timer.service';

@Component({
  selector: 'aqp-results-challenge',
  standalone: true,
  imports: [MatButtonModule, MatIconModule],
  templateUrl: './challenge.component.html',
  styleUrls: ['./challenge.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ChallengeComponent implements OnInit {
  // ── injects ─────────────────────────────────────────────────────
  private readonly metadataApi = inject(TopicQuizMetadataService);
  private readonly quizService = inject(QuizService);
  private readonly timerService = inject(TimerService);
  private readonly activatedRoute = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  // ── remaining variables ─────────────────────────────────────────
  quizName = '';
  currentQuizId = '';

  // S6a: metadata comes from TopicQuizMetadataService (API-backed), not
  // QuizDataService's bundled bank; milestoneFor() degrades to the id
  // itself if the metadata call is still in flight or fails.
  readonly milestoneName = computed(() =>
    this.metadataApi.milestoneFor(this.currentQuizId)
  );

  private readonly correctAnswersCount: Signal<number> =
    this.quizService.correctAnswersCountSig;
  readonly percentageCorrect = computed(() => {
    const total = this.quizService.totalQuestions();
    if (!total) return 0;
    return Math.round((100 * this.correctAnswersCount()) / total);
  });

  quizMetadata: Partial<QuizMetadata> = {
    totalQuestions: this.quizService.totalQuestions(),
    totalQuestionsAttempted: this.quizService.totalQuestions(),
    correctAnswersCount: this.quizService.correctAnswersCountSig,
    percentage: this.percentageCorrect(),
    completionTime: this.timerService.calculateTotalElapsedTime(
      this.timerService.elapsedTimes
    )
  };
  shareUrl = 'https://marvinrusinek.github.io/ng-quiz-platform/';
  readonly X_LOGO_PATH = X_LOGO_PATH;

  // TODO #79: the same share-links helpers as the Summary Statistics icons.
  private shareValues() {
    return {
      percentage: this.quizMetadata.percentage ?? this.percentageCorrect(),
      milestone: this.milestoneName(),
      shareUrl: this.shareUrl
    };
  }
  readonly xHref = computed(() => xShareHref(this.shareValues()));
  readonly emailHref = computed(() => emailShareHref(this.shareValues()));

  /**
   * Opens a share target in a new window, exactly as the former
   * target="_blank" rel="noopener noreferrer" links did: no opener
   * reference, no referrer.
   */
  openShare(href: string): void {
    window.open(href, '_blank', 'noopener,noreferrer');
  }

  ngOnInit(): void {
    // Get quizId from service (most reliable) or from route params
    this.currentQuizId =
      this.quizService.quizId ||
      this.activatedRoute.snapshot.paramMap.get('quizId') ||
      this.activatedRoute.parent?.snapshot.paramMap.get('quizId') ||
      '';
    this.quizName = this.currentQuizId;

    // Populates milestoneFor()'s backing signal. Shared, at-most-once-per-
    // page request — safe to call from every consumer.
    this.metadataApi
      .load()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe();
  }
}
