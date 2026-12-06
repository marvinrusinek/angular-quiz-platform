import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input
} from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

import {
  answeredPercent,
  formatAnsweredCount
} from '@features/progress/utils/quiz-completion-progress';

export type QuizCardProgressState = 'not-started' | 'incomplete' | 'completed';

const STATE_ICONS: Readonly<Record<QuizCardProgressState, string>> = {
  completed: 'check_circle',
  incomplete: 'schedule',
  'not-started': 'radio_button_unchecked'
};

/**
 * The progress block of a quiz card: a status line (icon, text and, when
 * there is one, the best score) above an 8px bar. Pure presentation: the
 * state, the answered counts and the best score are derived by the host
 * (QuizCompletionService); this component renders one block in every state
 * so the card height stays consistent.
 *
 * WHAT THE BAR MEANS. A topic quiz is COMPLETED when every question was
 * answered at least once (correct or not), whatever the score:
 *  - completed: full and green;
 *  - incomplete: a finished attempt left some questions unanswered
 *    (skipped, or timed out with no recorded answer). The indigo fill is
 *    the REAL answered / total of the best such attempt, never an estimate;
 *  - not started: an empty track.
 * The best score is separate text ("Best 80%"), independent of completion,
 * and never drives the bar.
 *
 * ACCESSIBILITY. Everything here is visual: the host marks it aria-hidden
 * and the card's own button already names the status, the answered count
 * and the best score. State is conveyed by text and an icon, not by colour
 * alone.
 */
@Component({
  selector: 'aqp-quiz-card-progress',
  standalone: true,
  imports: [MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './quiz-card-progress.component.html',
  styleUrl: './quiz-card-progress.component.scss'
})
export class QuizCardProgressComponent {
  /** Which progress state to render. */
  readonly state = input<QuizCardProgressState>('not-started');
  /**
   * Best score (0-100), independent of completion; shown whenever it was
   * recorded. Null hides it.
   */
  readonly bestScore = input<number | null>(null);
  /**
   * For an incomplete quiz: how many questions were answered in the best
   * finished attempt.
   */
  readonly answered = input<number | null>(null);
  /** For an incomplete quiz: how many questions the quiz has. */
  readonly total = input<number | null>(null);

  /** Completed: a check; incomplete: a clock; not started: an empty circle. */
  readonly icon = computed(() => STATE_ICONS[this.state()]);

  /** "7/10" for an incomplete quiz with known counts, else null. */
  readonly answeredLabel = computed(() =>
    this.state() === 'incomplete'
      ? formatAnsweredCount(this.answered(), this.total())
      : null
  );

  /**
   * The indigo fill width: the REAL answered / total of an incomplete quiz
   * (null for every other state: the stylesheet decides).
   */
  readonly fillPercent = computed(() =>
    this.state() === 'incomplete'
      ? answeredPercent(this.answered(), this.total())
      : null
  );
}
