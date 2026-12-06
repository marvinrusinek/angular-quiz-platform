import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input
} from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

export type QuizCardProgressState = 'not-started' | 'in-progress' | 'completed';

/**
 * The progress block of a quiz card: a status line (icon, text and, when
 * completed, the best score) above an 8px bar. Pure presentation: the state and
 * best score are derived by the host and this component renders one block in
 * every state so the card height stays consistent.
 *
 * WHAT THE BAR MEANS. A topic quiz is either completed or it is not: the host
 * emits only 'completed' and 'not-started' (an opened-but-unfinished quiz is
 * "not started" because a topic quiz cannot be resumed). The bar therefore shows
 * that state, never a score: full and green when completed, an empty track when
 * not started. The best score is separate text ("Best 80%"), and a completed
 * quiz stays completed whatever its score. 'in-progress' is kept for the type's
 * sake and is not produced today. It keeps its clock icon and label but an
 * EMPTY track: no measurable fraction exists, so none is drawn. Indigo fill
 * belongs here only once a real measure of progress is available.
 *
 * ACCESSIBILITY. Everything here is visual: the host marks it aria-hidden and
 * the card's own button already names the status and best score. State is
 * conveyed by text and an icon, not by colour alone.
 */
@Component({
  selector: 'aqp-quiz-card-progress',
  standalone: true,
  imports: [MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span
      class="quiz-card-progress"
      [class]="'quiz-card-progress--' + state()"
    >
      <span class="quiz-card-progress__row">
        <span class="quiz-card-progress__status">
          <mat-icon
            class="quiz-card-progress__icon"
            aria-hidden="true"
            >{{ icon() }}</mat-icon
          >
          @switch (state()) {
            @case ('completed') {
              <span
                class="quiz-card-progress__label"
                i18n
              >
                Completed
              </span>
            }
            @case ('in-progress') {
              <span
                class="quiz-card-progress__label"
                i18n
              >
                In Progress
              </span>
            }
            @default {
              <span
                class="quiz-card-progress__label"
                i18n
              >
                Not Started
              </span>
            }
          }
        </span>
        @if (state() === 'completed' && bestScore() !== null) {
          <span class="quiz-card-progress__score">
            <ng-container i18n>Best</ng-container>
            {{ bestScore() }}%
          </span>
        }
      </span>
      <span
        class="quiz-card-progress__track"
        aria-hidden="true"
      >
        <span class="quiz-card-progress__fill"></span>
      </span>
    </span>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
        min-width: 0;
      }

      .quiz-card-progress {
        --qcp-green: #1c7a44;
        --qcp-indigo: var(--qd-accent, #4f46e5);
        --qcp-muted: var(--qd-muted, #5b6472);
        --qcp-track: color-mix(
          in srgb,
          var(--qd-text, #1f2937) 14%,
          transparent
        );
        display: flex;
        flex-direction: column;
        gap: 6px;
        width: 100%;
        font-size: 12px;
        font-weight: 700;
        line-height: 1.4;
        letter-spacing: 0.3px;
      }

      :host-context([data-theme='dark']) .quiz-card-progress {
        --qcp-green: #4cc38a;
        --qcp-indigo: var(--qd-accent, #a5b4fc);
        --qcp-muted: var(--qd-muted, #b4bccd);
        --qcp-track: color-mix(
          in srgb,
          var(--qd-text, #f3f4f6) 20%,
          transparent
        );
      }

      /* Label on the left, the best score on the right, both above the bar. */
      .quiz-card-progress__row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        min-width: 0;
      }

      .quiz-card-progress__status {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        min-width: 0;
      }

      .quiz-card-progress__icon {
        flex: none;
        width: 16px;
        height: 16px;
        font-size: 16px;
        line-height: 16px;
      }

      .quiz-card-progress__score {
        flex: none;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
        color: var(--qcp-muted);
      }

      .quiz-card-progress__track {
        display: block;
        height: 8px;
        overflow: hidden;
        border-radius: 999px;
        background: var(--qcp-track);
      }

      .quiz-card-progress__fill {
        display: block;
        width: 0;
        height: 100%;
        border-radius: 999px;
      }

      .quiz-card-progress--not-started .quiz-card-progress__status {
        color: var(--qcp-muted);
      }

      .quiz-card-progress--in-progress .quiz-card-progress__status {
        color: var(--qcp-indigo);
      }

      .quiz-card-progress--completed .quiz-card-progress__status {
        color: var(--qcp-green);
      }

      .quiz-card-progress--completed .quiz-card-progress__fill {
        width: 100%;
        background: var(--qcp-green);
      }

      @media (forced-colors: active) {
        .quiz-card-progress__track {
          border: 1px solid CanvasText;
        }

        .quiz-card-progress__fill {
          background: CanvasText;
        }
      }
    `
  ]
})
export class QuizCardProgressComponent {
  /** Which progress state to render. */
  readonly state = input<QuizCardProgressState>('not-started');
  /** Best score (0-100); shown only in the completed state. Null hides the score. */
  readonly bestScore = input<number | null>(null);

  /** Completed: a check; in progress: a clock; not started: an empty circle. */
  readonly icon = computed(() => {
    switch (this.state()) {
      case 'completed':
        return 'check_circle';
      case 'in-progress':
        return 'schedule';
      default:
        return 'radio_button_unchecked';
    }
  });
}
