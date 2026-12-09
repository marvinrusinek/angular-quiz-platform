import {
  ChangeDetectionStrategy,
  Component,
  input,
  output
} from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

/**
 * Presentational search box. It renders an input (with an optional leading
 * icon and an optional clear button) and emits the current text — it does NOT
 * know about quiz data, filtering or sorting. The parent owns the state.
 */
@Component({
  selector: 'aqp-quiz-search',
  standalone: true,
  imports: [MatIconModule],
  templateUrl: './quiz-search.component.html',
  styleUrls: ['./quiz-search.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class QuizSearchComponent {
  // Id of the hidden span that names the input; unique per instance.
  private static nextId = 0;
  readonly nameId = `quiz-search-name-${QuizSearchComponent.nextId++}`;

  // Current text (owned by the parent; this component is a controlled input).
  readonly searchTerm = input('');
  // Presentation toggles.
  readonly showIcon = input(true);
  readonly showClear = input(true);
  readonly placeholder = input('Search by quiz name...');

  readonly searchTermChange = output<string>();

  onInput(value: string): void {
    this.searchTermChange.emit(value);
  }

  clear(): void {
    this.searchTermChange.emit('');
  }
}
