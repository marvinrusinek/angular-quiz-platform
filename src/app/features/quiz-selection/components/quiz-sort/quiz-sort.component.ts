import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output
} from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';

import {
  AlphaDirection,
  DifficultyDirection,
  SortPrimary
} from '@shared/models';

/**
 * Presentational sort control: two compact toggle buttons, `[ Difficulty ↑ ]`
 * and `[ A–Z ]`. They drive two sort dimensions, and the parent says which one is
 * PRIMARY (`primary`):
 *   - difficulty direction (↑ Beginner → Advanced / ↓ Advanced → Beginner) —
 *     quizzes grouped by difficulty
 *   - alphabetical direction (A–Z / Z–A) — one alphabetical list
 * Each button shows the direction of its own dimension. Activating the PRIMARY
 * sort's button flips its direction; activating the other button makes THAT sort
 * primary and keeps its direction (so choosing A–Z gives A–Z, not Z–A). When the
 * parent gives no `primary`, every activation flips its own dimension. It holds NO sorting logic and knows nothing about
 * quiz data — it reflects the current values and emits the new one; the parent
 * owns the state and performs the actual sort.
 *
 * The difficulty name states the applied direction; its tooltip explains the
 * action. The alphabetical name includes both the current order and the action.
 * Its tooltip matches that name to avoid a redundant accessible description.
 */
@Component({
  selector: 'aqp-quiz-sort',
  standalone: true,
  imports: [MatIconModule, MatTooltipModule],
  templateUrl: './quiz-sort.component.html',
  styleUrls: ['./quiz-sort.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class QuizSortComponent {
  readonly difficultyDirection = input.required<DifficultyDirection>();
  readonly alphaDirection = input.required<AlphaDirection>();
  /** The sort the user chose last. Null: no primary is tracked and every activation flips its own direction. */
  readonly primary = input<SortPrimary | null>(null);

  readonly difficultyDirectionChange = output<DifficultyDirection>();
  readonly alphaDirectionChange = output<AlphaDirection>();

  readonly difficultyLabel = computed(() =>
    this.difficultyDirection() === 'asc'
      ? $localize`Sort by difficulty ascending`
      : $localize`Sort by difficulty descending`
  );

  readonly difficultyHint = computed(() =>
    this.difficultyDirection() === 'asc'
      ? $localize`Beginner to Advanced. Select to sort Advanced to Beginner.`
      : $localize`Advanced to Beginner. Select to sort Beginner to Advanced.`
  );

  readonly alphaLabel = computed(() =>
    this.alphaDirection() === 'az'
      ? $localize`Sort alphabetically A to Z. Select to sort Z to A.`
      : $localize`Sort alphabetically Z to A. Select to sort A to Z.`
  );

  toggleDifficulty(): void {
    const direction = this.difficultyDirection();
    // Not the primary sort yet: choosing it keeps its direction.
    const activating =
      this.primary() !== null && this.primary() !== 'difficulty';
    this.difficultyDirectionChange.emit(
      activating ? direction : direction === 'asc' ? 'desc' : 'asc'
    );
  }

  toggleAlpha(): void {
    const direction = this.alphaDirection();
    // Not the primary sort yet: choosing it keeps its direction.
    const activating = this.primary() !== null && this.primary() !== 'alpha';
    this.alphaDirectionChange.emit(
      activating ? direction : direction === 'az' ? 'za' : 'az'
    );
  }
}
