import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import {
  QuizCardProgressComponent,
  QuizCardProgressState
} from './quiz-card-progress.component';

describe('QuizCardProgressComponent', () => {
  let fixture: ComponentFixture<QuizCardProgressComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [QuizCardProgressComponent] });
    fixture = TestBed.createComponent(QuizCardProgressComponent);
  });

  const set = (
    state: QuizCardProgressState,
    bestScore: number | null = null
  ): void => {
    fixture.componentRef.setInput('state', state);
    fixture.componentRef.setInput('bestScore', bestScore);
    fixture.detectChanges();
  };
  const text = (): string =>
    (fixture.nativeElement.textContent ?? '').replace(/\s+/g, ' ').trim();

  it('shows "Not Started"', () => {
    set('not-started');
    expect(text()).toContain('Not Started');
  });

  it('shows "In Progress"', () => {
    set('in-progress');
    expect(text()).toContain('In Progress');
  });

  it('shows "Completed" with the best score', () => {
    set('completed', 80);
    expect(text()).toContain('Completed');
    expect(text()).toContain('80%');
  });

  it('shows "Completed" without a score when best score is null', () => {
    set('completed', null);
    expect(text()).toContain('Completed');
    expect(text()).not.toContain('%');
  });

  it('does not show a best score in non-completed states', () => {
    set('in-progress', 90); // score ignored unless completed
    expect(text()).not.toContain('90');
  });

  describe('status icon, text and bar', () => {
    const host = (): HTMLElement => fixture.nativeElement as HTMLElement;
    const icon = (): string => (host().querySelector('mat-icon')?.textContent ?? '').trim();

    it('pairs every state with an icon AND visible status text (never colour alone)', () => {
      set('completed', 80);
      expect(icon()).toBe('check_circle');
      expect(text()).toContain('Completed');
      set('in-progress');
      expect(icon()).toBe('schedule');
      expect(text()).toContain('In Progress');
      set('not-started');
      expect(icon()).toBe('radio_button_unchecked');
      expect(text()).toContain('Not Started');
    });

    it('In Progress keeps its clock icon and label but draws NO fill: there is no measurable progress yet', () => {
      set('in-progress');
      const src = readFileSync(
        join(process.cwd(), 'src/app/features/quiz-selection/components/quiz-card-progress/quiz-card-progress.component.ts'),
        'utf8'
      );
      const flat = src.split(String.fromCharCode(13)).join('').split(String.fromCharCode(10)).join(' ').split(' ').filter(Boolean).join(' ');
      expect(flat).not.toContain('--in-progress .quiz-card-progress__fill');
      expect(flat).not.toContain('width: 50%');
      expect(flat).toContain('.quiz-card-progress__fill { display: block; width: 0;');
    });

    it('shows the best score only for a completed quiz, including a recorded 0%', () => {
      set('completed', 0);
      expect(text()).toContain('Best 0%');
      set('completed', null);
      expect(host().querySelector('.quiz-card-progress__score')).toBeNull();
      set('not-started', 70);
      expect(host().querySelector('.quiz-card-progress__score')).toBeNull();
    });

    it('is purely visual: one decorative 8px track, no progressbar role, no values, no focusable content', () => {
      set('completed', 80);
      const track = host().querySelector('.quiz-card-progress__track');
      expect(track?.getAttribute('aria-hidden')).toBe('true');
      expect(host().querySelector('mat-icon')?.getAttribute('aria-hidden')).toBe('true');
      // (mat-icon carries role=img itself; it is aria-hidden above, so nothing is announced)
      expect(host().querySelector('[role=progressbar], [aria-valuenow], [tabindex], a, button, input')).toBeNull();
      expect(host().querySelector('[role]:not(mat-icon)')).toBeNull();
    });

    it('keeps one block per state with the same structure (label row above the bar) so cards stay aligned', () => {
      for (const state of ['not-started', 'in-progress', 'completed'] as const) {
        set(state, 50);
        expect(host().querySelectorAll('.quiz-card-progress__row').length).toBe(1);
        expect(host().querySelectorAll('.quiz-card-progress__track').length).toBe(1);
        expect(host().querySelector('.quiz-card-progress')?.className).toContain('quiz-card-progress--' + state);
      }
    });

    it('the bar shows completion state, never the score: no width is bound to the best score', () => {
      const src = readFileSync(
        join(process.cwd(), 'src/app/features/quiz-selection/components/quiz-card-progress/quiz-card-progress.component.ts'),
        'utf8'
      );
      const flat = src.split(String.fromCharCode(13)).join('').split(String.fromCharCode(10)).join(' ').split(' ').filter(Boolean).join(' ');
      expect(flat).not.toContain('[style.width]');
      expect(flat).not.toContain('[ngStyle]');
      expect(flat).toContain('--completed .quiz-card-progress__fill { width: 100%;');
      expect(flat).toContain('.quiz-card-progress__fill { display: block; width: 0;');
      expect(flat).toContain('.quiz-card-progress__track { display: block; height: 8px;');
      expect(flat).toContain('border-radius: 999px;');
    });
  });
});
