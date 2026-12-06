import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import {
  QuizCardProgressComponent,
  QuizCardProgressState
} from './quiz-card-progress.component';

const COMPONENT_DIR = 'src/app/features/quiz-selection/components/quiz-card-progress/';

const readComponentFile = (extension: 'ts' | 'scss' | 'html'): string =>
  readFileSync(
    join(process.cwd(), COMPONENT_DIR + 'quiz-card-progress.component.' + extension),
    'utf8'
  );

/** One line, single spaces: so a pin does not depend on the source formatting. */
const flatten = (source: string): string =>
  source
    .split(String.fromCharCode(13))
    .join('')
    .split(String.fromCharCode(10))
    .join(' ')
    .split(' ')
    .filter(Boolean)
    .join(' ');

describe('QuizCardProgressComponent', () => {
  let fixture: ComponentFixture<QuizCardProgressComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [QuizCardProgressComponent] });
    fixture = TestBed.createComponent(QuizCardProgressComponent);
  });

  const set = (
    state: QuizCardProgressState,
    bestScore: number | null = null,
    answered: number | null = null,
    total: number | null = null
  ): void => {
    fixture.componentRef.setInput('state', state);
    fixture.componentRef.setInput('bestScore', bestScore);
    fixture.componentRef.setInput('answered', answered);
    fixture.componentRef.setInput('total', total);
    fixture.detectChanges();
  };
  const host = (): HTMLElement => fixture.nativeElement as HTMLElement;
  const text = (): string =>
    (host().textContent ?? '').replace(/\s+/g, ' ').trim();
  const icon = (): string =>
    (host().querySelector('mat-icon')?.textContent ?? '').trim();

  it('shows "Not Started"', () => {
    set('not-started');
    expect(text()).toContain('Not Started');
  });

  it('shows "Incomplete" with the REAL answered / total', () => {
    set('incomplete', null, 7, 10);
    expect(text()).toContain('Incomplete');
    expect(text()).toContain('7/10');
  });

  it('shows "Incomplete" without counts when they are not known', () => {
    set('incomplete');
    expect(text()).toContain('Incomplete');
    expect(host().querySelector('.quiz-card-progress__counts')).toBeNull();
  });

  it('shows "Completed" with the best score', () => {
    set('completed', 80);
    expect(text()).toContain('Completed');
    expect(text()).toContain('80%');
  });

  it('shows "Completed" without a score when there is none', () => {
    set('completed', null);
    expect(text()).toContain('Completed');
    expect(text()).not.toContain('%');
  });

  it('shows the best score for an incomplete quiz too: it is independent of completion', () => {
    set('incomplete', 40, 7, 10);
    expect(text()).toContain('Best 40%');
    set('completed', 40);
    expect(text()).toContain('Best 40%');
  });

  it('never shows a score for a quiz that was not started', () => {
    set('not-started', 90);
    expect(text()).not.toContain('90');
  });

  describe('status icon, text and bar', () => {
    it('pairs every state with an icon AND visible status text (never colour alone)', () => {
      set('completed', 80);
      expect(icon()).toBe('check_circle');
      expect(text()).toContain('Completed');
      set('incomplete', null, 3, 10);
      expect(icon()).toBe('schedule');
      expect(text()).toContain('Incomplete');
      set('not-started');
      expect(icon()).toBe('radio_button_unchecked');
      expect(text()).toContain('Not Started');
    });

    it('is purely visual: one decorative 8px track, no progressbar role, no values, no focusable content', () => {
      set('incomplete', 60, 7, 10);
      const track = host().querySelector('.quiz-card-progress__track');
      expect(track?.getAttribute('aria-hidden')).toBe('true');
      expect(host().querySelector('mat-icon')?.getAttribute('aria-hidden')).toBe('true');
      // (mat-icon carries role=img itself; it is aria-hidden above, so nothing is announced)
      expect(host().querySelector('[role=progressbar], [aria-valuenow], [tabindex], a, button, input')).toBeNull();
      expect(host().querySelector('[role]:not(mat-icon)')).toBeNull();
    });

    it('keeps one block per state with the same structure (label row above the bar) so cards stay aligned', () => {
      for (const state of ['not-started', 'incomplete', 'completed'] as const) {
        set(state, 50, 5, 10);
        expect(host().querySelectorAll('.quiz-card-progress__row').length).toBe(1);
        expect(host().querySelectorAll('.quiz-card-progress__track').length).toBe(1);
        expect(host().querySelector('.quiz-card-progress')?.className).toContain('quiz-card-progress--' + state);
      }
    });
  });

  describe('the bar shows completion, never the score', () => {
    const fill = (): HTMLElement => host().querySelector('.quiz-card-progress__fill') as HTMLElement;

    it('an incomplete quiz fills by its real answered / total', () => {
      set('incomplete', 100, 7, 10);
      expect(fill().style.width).toBe('70%'); // not the 100% best score
      set('incomplete', 5, 1, 3);
      expect(fill().style.width).toBe('33%');
    });

    it('sets no inline width for completed (full by CSS), not started (empty) or incomplete without counts', () => {
      for (const [state, answered, total] of [['completed', 5, 10], ['not-started', 5, 10], ['incomplete', null, null], ['incomplete', 3, 0]] as const) {
        set(state, 80, answered, total);
        expect(fill().style.width).toBe('');
      }
    });

    it('the stylesheet: an 8px rounded track, a full green completed fill, an indigo incomplete fill', () => {
      const flat = flatten(readComponentFile('scss'));
      expect(flat).toContain('.quiz-card-progress__track { display: block; height: 8px;');
      expect(flat).toContain('border-radius: 999px;');
      expect(flat).toContain('.quiz-card-progress--completed .quiz-card-progress__fill { width: 100%;');
      expect(flat).toContain('.quiz-card-progress--incomplete .quiz-card-progress__fill { background: var(--qcp-indigo);');
      expect(flat).toContain('.quiz-card-progress__fill { display: block; width: 0;');
      expect(flat).not.toContain('--in-progress');
    });

    it('the template binds the fill width only to the answered percentage, never to the best score', () => {
      const flat = flatten(readComponentFile('html'));
      expect(flat).toContain('[style.width.%]="fillPercent()"');
      expect(flat).not.toContain('bestScore()%');
      expect(flat).not.toContain('style.width.%]="bestScore');
    });

    it('the template and styles live in their own files', () => {
      const component = readComponentFile('ts');
      expect(component).toContain("templateUrl: './quiz-card-progress.component.html'");
      expect(component).toContain("styleUrl: './quiz-card-progress.component.scss'");
      expect(component).not.toContain('template: `');
      expect(component).not.toContain('styles: [');
    });
  });
});
