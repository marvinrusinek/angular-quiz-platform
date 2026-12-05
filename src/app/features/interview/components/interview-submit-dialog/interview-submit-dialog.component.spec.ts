import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { provideNoopAnimations } from '@angular/platform-browser/animations';

import {
  InterviewSubmitDialogComponent,
  InterviewSubmitDialogData
} from './interview-submit-dialog.component';

const close = jest.fn();

function render(data: Partial<InterviewSubmitDialogData> = {}) {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    imports: [InterviewSubmitDialogComponent],
    providers: [
      provideNoopAnimations(),
      { provide: MatDialogRef, useValue: { close } },
      {
        provide: MAT_DIALOG_DATA,
        useValue: {
          answered: 7,
          unanswered: 3,
          timeRemaining: '12:30',
          markedCount: 0,
          ...data
        }
      }
    ]
  });
  const fixture = TestBed.createComponent(InterviewSubmitDialogComponent);
  fixture.detectChanges();
  return fixture;
}

describe('InterviewSubmitDialogComponent — Narrator statistic groups', () => {
  beforeEach(() => close.mockReset());

  it('reads each statistic (label + value) as ONE group with one exposed text node', () => {
    const el = render().nativeElement as HTMLElement;
    const groups = [
      ...el.querySelectorAll<HTMLElement>('.submit-summary > [role="group"]')
    ];
    expect(groups.length).toBe(3);
    expect(
      groups.map((g) =>
        [...g.querySelectorAll('.intro-exposed-text')].map((n) => n.textContent)
      )
    ).toEqual([['Answered, 7'], ['Unanswered, 3'], ['Time remaining, 12:30']]);
    for (const g of groups) {
      expect(
        g.querySelector('[data-intro-visible]')?.getAttribute('aria-hidden')
      ).toBe('true');
    }
    // One stop per statistic, not one for the whole list; no list positions.
    expect(el.querySelector('.submit-summary')?.getAttribute('role')).toBe(
      'none'
    );
  });

  it('keeps the visible label and value for sighted users', () => {
    const el = render().nativeElement as HTMLElement;
    const first = el.querySelector('.submit-summary > div') as HTMLElement;
    expect(first.querySelector('dt')?.textContent?.trim()).toBe('Answered');
    expect(first.querySelector('dd')?.textContent?.trim()).toBe('7');
  });

  it('updates the spoken text with the data', () => {
    const el = render({ answered: 0, unanswered: 10, timeRemaining: '00:05' })
      .nativeElement as HTMLElement;
    const spoken = [...el.querySelectorAll('.intro-exposed-text')].map(
      (n) => n.textContent
    );
    expect(spoken).toEqual([
      'Answered, 0',
      'Unanswered, 10',
      'Time remaining, 00:05'
    ]);
  });

  it('keeps both confirmation buttons working', () => {
    const el = render().nativeElement as HTMLElement;
    const buttons = [
      ...el.querySelectorAll('mat-dialog-actions button')
    ] as HTMLButtonElement[];
    expect(buttons.map((b) => b.textContent?.trim())).toEqual([
      'Continue Assessment',
      'Submit Assessment'
    ]);
    buttons[0].click();
    buttons[1].click();
    expect(close.mock.calls).toEqual([[false], [true]]);
  });

  it('still shows the marked-for-review note only when there are marked questions', () => {
    expect(
      render({ markedCount: 0 }).nativeElement.querySelector(
        '.submit-marked-notice'
      )
    ).toBeNull();
    expect(
      render({ markedCount: 2 }).nativeElement.querySelector(
        '.submit-marked-notice'
      )
    ).not.toBeNull();
  });
});
