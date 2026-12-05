import { ApplicationRef } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { InterviewPaginatorComponent } from './interview-paginator.component';

describe('InterviewPaginatorComponent', () => {
  let fixture: ComponentFixture<InterviewPaginatorComponent>;
  let component: InterviewPaginatorComponent;

  function setup(
    total: number,
    current: number,
    answered: ReadonlySet<number> = new Set(),
    marked: ReadonlySet<number> = new Set()
  ) {
    fixture = TestBed.createComponent(InterviewPaginatorComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('total', total);
    fixture.componentRef.setInput('currentIndex', current);
    fixture.componentRef.setInput('answered', answered);
    fixture.componentRef.setInput('marked', marked);
    fixture.detectChanges();
  }

  const pageButtons = () =>
    Array.from(
      fixture.nativeElement.querySelectorAll('.pg-page')
    ) as HTMLButtonElement[];
  const pageNumbers = () =>
    pageButtons().map((b) => Number(b.textContent!.trim()));

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InterviewPaginatorComponent]
    }).compileComponents();
  });

  it('renders numeric page buttons on desktop', () => {
    setup(20, 7);
    expect(pageButtons().length).toBeGreaterThan(0);
  });

  it('always represents the current question', () => {
    setup(20, 7);
    const current = fixture.nativeElement.querySelector(
      '.pg-page.current'
    ) as HTMLButtonElement;
    expect(current).toBeTruthy();
    expect(Number(current.textContent!.trim())).toBe(8); // 0-based 7 → shown "8"
    expect(current.getAttribute('aria-current')).toBe('true');
  });

  it('shows the first and last question', () => {
    setup(20, 7);
    const nums = pageNumbers();
    expect(nums).toContain(1);
    expect(nums).toContain(20);
  });

  it('shows ellipses for omitted ranges', () => {
    setup(20, 7);
    const ellipses = fixture.nativeElement.querySelectorAll('.pg-ellipsis');
    expect(ellipses.length).toBe(2); // 1 … 6 7 8 9 10 … 20
  });

  it('does not render ellipses when everything fits', () => {
    setup(5, 2);
    expect(fixture.nativeElement.querySelectorAll('.pg-ellipsis').length).toBe(
      0
    );
    expect(pageNumbers()).toEqual([1, 2, 3, 4, 5]);
  });

  it('emits the target index when a page is clicked', () => {
    setup(20, 7);
    const emitted: number[] = [];
    component.select.subscribe((i) => emitted.push(i));
    const last = pageButtons().find((b) => b.textContent!.trim() === '20')!;
    last.click();
    expect(emitted).toEqual([19]); // "20" → 0-based 19
  });

  it('every gap is a real, named button (not a non-actionable list item), and its "…" text stays', () => {
    setup(30, 15);
    const gaps = Array.from(
      fixture.nativeElement.querySelectorAll('.pg-ellipsis')
    ) as HTMLElement[];
    expect(gaps.length).toBe(2);
    for (const g of gaps) {
      expect(g.tagName.toLowerCase()).toBe('button');
      expect(g.getAttribute('type')).toBe('button');
      expect(g.hasAttribute('aria-hidden')).toBe(false);
      expect((g as HTMLButtonElement).disabled).toBe(false);
      expect(g.textContent!.trim()).toBe('…');
      expect(g.closest('li')).toBeNull();
      expect(g.querySelector('[aria-hidden="true"]')?.textContent?.trim()).toBe(
        '…'
      );
    }
    expect(gaps.map((g) => g.getAttribute('aria-label'))).toEqual([
      'Show questions 2 to 13',
      'Show questions 19 to 29'
    ]);
  });

  it('a single hidden question is named "Show question N"', () => {
    setup(5, 0); // shows 1 2 3 and 5, hiding exactly question 4
    const gap = fixture.nativeElement.querySelector(
      '.pg-ellipsis'
    ) as HTMLElement;
    expect(gap.getAttribute('aria-label')).toBe('Show question 4');
  });

  it('activating a gap lists its questions in place, makes each one a numbered button, and focuses the first', () => {
    setup(30, 0);
    document.body.appendChild(fixture.nativeElement);
    const gap = fixture.nativeElement.querySelector(
      '.pg-ellipsis'
    ) as HTMLButtonElement;
    expect(gap.getAttribute('aria-label')).toBe('Show questions 4 to 29');
    gap.click();
    fixture.detectChanges();
    TestBed.inject(ApplicationRef).tick();
    expect(fixture.nativeElement.querySelector('.pg-ellipsis')).toBeNull();
    expect(pageNumbers()).toEqual(Array.from({ length: 30 }, (_, i) => i + 1));
    expect(document.activeElement).toBe(
      pageButtons().find((b) => b.textContent!.trim() === '4')
    );
    const emitted: number[] = [];
    component.select.subscribe((i) => emitted.push(i));
    pageButtons()
      .find((b) => b.textContent!.trim() === '17')!
      .click();
    expect(emitted).toEqual([16]); // any question can be reached directly
    fixture.nativeElement.remove();
  });

  it('an opened gap closes again once the current question changes', () => {
    setup(30, 0);
    (
      fixture.nativeElement.querySelector('.pg-ellipsis') as HTMLButtonElement
    ).click();
    fixture.detectChanges();
    expect(pageNumbers().length).toBe(30);
    fixture.componentRef.setInput('currentIndex', 16);
    fixture.detectChanges();
    expect(pageNumbers().length).toBeLessThan(30);
    expect(fixture.nativeElement.querySelectorAll('.pg-ellipsis').length).toBe(
      2
    );
  });

  it('gaps are disabled together with every other control while the save gate is on, and do nothing', () => {
    setup(30, 15);
    fixture.componentRef.setInput('disabled', true);
    fixture.detectChanges();
    const gap = fixture.nativeElement.querySelector(
      '.pg-ellipsis'
    ) as HTMLButtonElement;
    expect(gap.disabled).toBe(true);
    component.openGap({ from: 1, to: 12 });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('.pg-ellipsis').length).toBe(
      2
    );
  });

  it('conveys answered state via a filled-background class + accessible label', () => {
    setup(10, 3, new Set([2])); // current Q4; Q3 answered; window covers Q1–Q6 + Q10
    const q3 = pageButtons().find((b) => b.textContent!.trim() === '3')!;
    expect(q3.classList.contains('answered')).toBe(true);
    expect(q3.getAttribute('aria-label')).toBe('Go to question 3, answered');

    const q5 = pageButtons().find((b) => b.textContent!.trim() === '5')!;
    expect(q5.classList.contains('answered')).toBe(false);
    expect(q5.getAttribute('aria-label')).toBe(
      'Go to question 5, not answered'
    );
  });

  describe('marked for review', () => {
    it('conveys marked state via its own class + accessible label suffix', () => {
      setup(10, 3, new Set(), new Set([4])); // Q5 marked, window covers Q1–Q6 + Q10
      const q5 = pageButtons().find((b) => b.textContent!.trim() === '5')!;
      expect(q5.classList.contains('marked')).toBe(true);
      expect(q5.getAttribute('aria-label')).toBe(
        'Go to question 5, not answered, marked for review'
      );

      const q3 = pageButtons().find((b) => b.textContent!.trim() === '3')!;
      expect(q3.classList.contains('marked')).toBe(false);
      expect(q3.getAttribute('aria-label')).toBe(
        'Go to question 3, not answered'
      );
    });

    it('combines with answered — a question can be both at once, neither class overwrites the other', () => {
      setup(10, 3, new Set([4]), new Set([4])); // Q5 answered AND marked
      const q5 = pageButtons().find((b) => b.textContent!.trim() === '5')!;
      expect(q5.classList.contains('answered')).toBe(true);
      expect(q5.classList.contains('marked')).toBe(true);
      expect(q5.getAttribute('aria-label')).toBe(
        'Go to question 5, answered, marked for review'
      );
    });

    it('never exposes correctness via the marked state', () => {
      setup(10, 0, new Set(), new Set([1, 2]));
      for (const b of pageButtons()) {
        expect(b.className).not.toMatch(/correct|incorrect|wrong|right/i);
      }
    });

    it('defaults to an empty set so the component works standalone', () => {
      fixture = TestBed.createComponent(InterviewPaginatorComponent);
      component = fixture.componentInstance;
      fixture.componentRef.setInput('total', 10);
      fixture.componentRef.setInput('currentIndex', 0);
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('.pg-page.marked')).toBeNull();
    });
  });

  it('never exposes correctness on any page', () => {
    setup(10, 0, new Set([1, 2]));
    for (const b of pageButtons()) {
      expect(b.className).not.toMatch(/correct|incorrect|wrong|right/i);
      expect(b.getAttribute('aria-label')).not.toMatch(
        /correct|incorrect|wrong/i
      );
    }
  });

  it('HIDES Prev at the first question and HIDES Next at the last', () => {
    setup(20, 0);
    // Prev is hidden on Q1 (nothing to go back to), mirroring Next on the last.
    expect(fixture.nativeElement.querySelector('.pg-prev')).toBeNull(); // Prev hidden on first
    expect(fixture.nativeElement.querySelector('.pg-next')).toBeTruthy(); // Next shown

    setup(20, 19);
    expect(fixture.nativeElement.querySelector('.pg-prev')).toBeTruthy(); // Prev shown
    expect(fixture.nativeElement.querySelector('.pg-next')).toBeNull(); // Next hidden on last
  });

  // ── no status gate ─────────────────────────────────────────────────
  // Next, Previous, the numbered buttons and the gaps are all available whatever a question's status is (answered, unanswered,
  // skipped, marked, visited or not). Only the save gate (`disabled`, below) ever blocks them.
  describe("navigation is never gated by a question's status", () => {
    const nextBtn = () =>
      fixture.nativeElement.querySelector(
        '.pg-next'
      ) as HTMLButtonElement | null;

    it('keeps Next enabled on an unanswered question, with no "answer to continue" tooltip', () => {
      setup(10, 0, new Set());
      expect(nextBtn()!.disabled).toBe(false);
      expect(nextBtn()!.hasAttribute('title')).toBe(false);
    });

    it('emits from goNext() on an unanswered question', () => {
      setup(10, 0, new Set());
      const emitted: number[] = [];
      component.select.subscribe((i) => emitted.push(i));
      component.goNext();
      expect(emitted).toEqual([1]);
    });

    it('keeps every control enabled for answered, unanswered and marked questions alike', () => {
      setup(10, 5, new Set([0, 5]), new Set([2, 5]));
      const all = Array.from(
        fixture.nativeElement.querySelectorAll('button')
      ) as HTMLButtonElement[];
      expect(all.length).toBeGreaterThan(3);
      expect(all.every((b) => !b.disabled)).toBe(true);
    });

    it('repeated non-sequential jumps: forward over unanswered questions, back to earlier ones, straight to either end', () => {
      setup(10, 0, new Set([0]));
      const emitted: number[] = [];
      component.select.subscribe((i) => emitted.push(i));
      const click = (n: number): void => {
        pageButtons()
          .find((b) => b.textContent!.trim() === String(n))!
          .click();
        fixture.componentRef.setInput('currentIndex', n - 1);
        fixture.detectChanges();
      };
      click(3);
      click(1);
      click(2);
      click(10);
      click(9);
      click(1);
      expect(emitted).toEqual([2, 0, 1, 9, 8, 0]);
    });
  });

  /**
   * `disabled` is the save gate: while an answer is being written to the
   * backend — or after a write failed — leaving the question would strand it.
   * It blocks EVERY direction, including Previous, Next, direct page jumps and
   * the gaps.
   */
  describe('disabled (save gate)', () => {
    function gated(current = 5) {
      setup(20, current, new Set([0, 1, 2, 3, 4, 5]));
      fixture.componentRef.setInput('disabled', true);
      fixture.detectChanges();
    }

    it('disables Previous, Next and every page button', () => {
      gated();
      expect(
        (fixture.nativeElement.querySelector('.pg-prev') as HTMLButtonElement)
          .disabled
      ).toBe(true);
      expect(
        (fixture.nativeElement.querySelector('.pg-next') as HTMLButtonElement)
          .disabled
      ).toBe(true);
      expect(pageButtons().every((b) => b.disabled)).toBe(true);
    });

    it('emits nothing from a page click, goNext(), goPrevious() or goTo()', () => {
      gated();
      const emitted: number[] = [];
      component.select.subscribe((i) => emitted.push(i));

      pageButtons()[0]!.click();
      component.goNext();
      component.goPrevious();
      component.goTo(9);

      expect(emitted).toEqual([]);
    });

    it('defaults to enabled so the component works standalone', () => {
      setup(20, 5, new Set([5]));
      expect(component.disabled()).toBe(false);
      expect(
        (fixture.nativeElement.querySelector('.pg-next') as HTMLButtonElement)
          .disabled
      ).toBe(false);
    });

    it('re-enables every direction once the gate clears', () => {
      gated();
      fixture.componentRef.setInput('disabled', false);
      fixture.detectChanges();

      const emitted: number[] = [];
      component.select.subscribe((i) => emitted.push(i));
      component.goPrevious();
      component.goNext();

      expect(emitted).toEqual([4, 6]);
      expect(pageButtons().every((b) => !b.disabled)).toBe(true);
    });
  });

  it('renders the compact "Question X of Y" indicator for mobile', () => {
    setup(20, 7);
    const compact = fixture.nativeElement.querySelector(
      '.pg-compact'
    ) as HTMLElement;
    expect(compact.textContent!.replace(/\s+/g, ' ').trim()).toBe(
      'Question 8 of 20'
    );
  });

  it('every question number is a native, enabled, named button, with NO list semantics and NO separate text item', () => {
    setup(8, 1);
    const el = fixture.nativeElement as HTMLElement;
    // modelled on the working Topic Quiz paging dots: plain container, controls as its direct children
    expect(
      el.querySelector(
        'ol, ul, li, [role="list"], [role="listitem"], [role="none"], [role="presentation"]'
      )
    ).toBeNull();
    const container = el.querySelector('.pg-pages') as HTMLElement;
    expect(container.tagName).toBe('DIV');
    expect(
      Array.from(container.children).every((c) => c.tagName === 'BUTTON')
    ).toBe(true);
    for (const b of pageButtons()) {
      expect(b.parentElement).toBe(container);
      expect(b.tagName).toBe('BUTTON');
      expect(b.type).toBe('button');
      expect(b.disabled).toBe(false);
      expect(b.hasAttribute('role')).toBe(false);
      expect(b.hasAttribute('tabindex')).toBe(false);
      expect(b.getAttribute('aria-label')).toMatch(/^Go to question [0-9]+/);
      // the visible number is hidden from assistive technology: the button's name is its aria-label, so the number text cannot
      // become a second, non-actionable stop
      expect(
        Array.from(b.children).map((c) => c.getAttribute('aria-hidden'))
      ).toEqual(['true']);
      expect(b.textContent!.trim()).toMatch(/^[0-9]+$/);
    }
    // The current question is identified accessibly, and only it.
    const current = pageButtons().filter(
      (b) => b.getAttribute('aria-current') === 'true'
    );
    expect(current.map((b) => b.textContent!.trim())).toEqual(['2']);
  });

  it('clicking ANY number navigates to it whatever its answer status (answered, unanswered, skipped, marked)', () => {
    setup(8, 0, new Set([0, 1]), new Set([4]));
    const emitted: number[] = [];
    component.select.subscribe((i) => emitted.push(i));
    for (const n of [8, 3, 5, 2, 1, 7]) {
      const btn = pageButtons().find(
        (b) => b.textContent!.trim() === String(n)
      );
      if (!btn) {
        // outside the window: open the gap that hides it first, as a user would
        (
          fixture.nativeElement.querySelector(
            '.pg-ellipsis'
          ) as HTMLButtonElement
        ).click();
        fixture.detectChanges();
      }
      pageButtons()
        .find((b) => b.textContent!.trim() === String(n))!
        .click();
    }
    expect(emitted).toEqual([7, 2, 4, 1, 0, 6]);
  });
});
