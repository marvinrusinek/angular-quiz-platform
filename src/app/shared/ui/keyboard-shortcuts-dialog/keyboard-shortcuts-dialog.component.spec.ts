import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ApplicationRef } from '@angular/core';
import { By } from '@angular/platform-browser';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { Subject } from 'rxjs';

import { IntroExposedTextDirective } from '@shared/ui/intro-exposed-text/intro-exposed-text.directive';

import {
  KeyboardShortcutsDialogComponent,
  KEYBOARD_SHORTCUTS_FALLBACK_MS,
  KEYBOARD_SHORTCUTS_SETTLE_MS,
  KeyboardShortcutsDialogData
} from '@shared/ui/keyboard-shortcuts-dialog/keyboard-shortcuts-dialog.component';

/**
 * The dialog is shared by the topic quiz and Interview Mode; only `data.mode`
 * differs. These tests pin the contract that matters: each mode documents ONLY
 * the shortcuts that actually work on that surface.
 *
 * Interview Mode now has its own arrow-key navigation (InterviewSessionComponent
 * #onGlobalKey), so ←/→ ARE documented as Previous/Next Question. It stands down
 * while an answer option has focus, so the options section documents ↑/↓ moving
 * between options — the dialog has to describe both, or a keyboard user will
 * think one of them is broken.
 */
describe('KeyboardShortcutsDialogComponent', () => {
  let fixture: ComponentFixture<KeyboardShortcutsDialogComponent>;

  /** Emits when the (mock) dialog's open animation has finished, like MatDialogRef.afterOpened(). */
  let opened: Subject<void>;

  async function setup(
    data: KeyboardShortcutsDialogData | null,
    withDialogRef = false
  ) {
    TestBed.resetTestingModule();
    opened = new Subject<void>();
    await TestBed.configureTestingModule({
      imports: [KeyboardShortcutsDialogComponent],
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: data },
        ...(withDialogRef
          ? [
              {
                provide: MatDialogRef,
                useValue: { afterOpened: () => opened.asObservable() }
              }
            ]
          : [])
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(KeyboardShortcutsDialogComponent);
    fixture.detectChanges();
  }

  const text = () =>
    (fixture.nativeElement as HTMLElement).textContent!.replace(/\s+/g, ' ');
  const kbds = () =>
    Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('kbd')
    ).map((k) => k.textContent!.trim());

  describe('topic quiz mode (default)', () => {
    it('defaults to quiz mode when no data is supplied', async () => {
      await setup(null);
      expect(fixture.componentInstance.mode).toBe('quiz');
      expect(fixture.componentInstance.isInterview).toBe(false);
    });

    it('documents the quiz shortcuts', async () => {
      await setup({ mode: 'quiz' });
      expect(text()).toContain('Select option 1');
      expect(text()).toContain('Previous Question');
      expect(text()).toContain('Next Question');
    });
  });

  describe('interview mode', () => {
    beforeEach(async () => {
      await setup({ mode: 'interview' });
    });

    it('uses the interview mode + title', () => {
      expect(fixture.componentInstance.isInterview).toBe(true);
      expect(text()).toContain('Assessment Keyboard Shortcuts');
    });

    it('documents only shortcuts that work in Interview Mode', () => {
      const t = text();
      expect(t).toContain('Tab');
      expect(t).toContain('Activate the focused button or control');
      expect(t).toContain('Exit Full Screen');
    });

    it('documents arrow-key question navigation', () => {
      const t = text();
      expect(t).toContain('Previous Question');
      expect(t).toContain('Next Question');
    });

    it('explains that arrows move between options while an option is focused', () => {
      // Both behaviours are real; omitting this makes arrow navigation look broken
      // whenever focus happens to sit on a radio.
      expect(text()).toContain('while an option is focused');
    });

    it('flags that leaving Full Screen records a focus change', () => {
      expect(text()).toContain('(Focus Change Recorded)');
    });

    it('does NOT document topic-quiz-only shortcuts', () => {
      const t = text();
      expect(t).not.toContain('Select option 1');
      expect(t).not.toContain('Check Answer');
      expect(t).not.toContain('Reveal Answer');
    });

    it('renders every shortcut with a semantic <kbd> element', () => {
      const keys = kbds();
      expect(keys).toContain('Tab');
      expect(keys).toContain('Shift');
      expect(keys).toContain('Enter');
      expect(keys).toContain('Esc');
      expect(keys.length).toBeGreaterThanOrEqual(6);
    });

    it('gives arrow keycaps screen-reader labels', () => {
      const labelled = Array.from(
        (fixture.nativeElement as HTMLElement).querySelectorAll(
          'kbd[aria-label]'
        )
      ).map((k) => k.getAttribute('aria-label'));
      expect(labelled).toContain('Left arrow key');
      expect(labelled).toContain('Right arrow key');
      expect(labelled).toContain('Escape key');
    });

    it('exposes the ids the dialog config points aria-labelledby/describedby at', () => {
      const el = fixture.nativeElement as HTMLElement;
      expect(el.querySelector('#ksd-title')).toBeTruthy();
      expect(el.querySelector('#ksd-desc')).toBeTruthy();
    });
  });

  describe('interview mode: Narrator structure (heading and each shortcut row expose ONE text node)', () => {
    beforeEach(async () => {
      await setup({ mode: 'interview' });
    });

    const root = (): HTMLElement => fixture.nativeElement as HTMLElement;
    const heading = (): HTMLElement => root().querySelector('#ksd-title')!;
    const rows = (): HTMLElement[] =>
      Array.from(root().querySelectorAll<HTMLElement>('.ksd-row-box'));
    /** Everything inside `el` that is not hidden from assistive technology and is not the container itself. */
    const exposedDescendants = (el: HTMLElement): Element[] =>
      Array.from(el.querySelectorAll('*')).filter(
        (n) => n.closest('[aria-hidden="true"]') === null
      );
    /** Visible text without the Material icon ligature names (arrow_back ...), whitespace removed. */
    const visibleSquash = (el: HTMLElement): string => {
      const clone = el.cloneNode(true) as HTMLElement;
      clone.querySelectorAll('mat-icon').forEach((i) => i.remove());
      return clone.textContent!.replace(/\s+/g, '');
    };

    it('the heading is a programmatic focus target (tabindex -1, not a Tab stop) that exposes exactly ONE text node', () => {
      const h = heading();
      expect(h.tagName).toBe('H2');
      expect(h.getAttribute('tabindex')).toBe('-1');
      const exposed = exposedDescendants(h);
      expect(exposed.length).toBe(1);
      expect(exposed[0]!.classList.contains('intro-exposed-text')).toBe(true);
      expect(exposed[0]!.textContent).toBe('Assessment Keyboard Shortcuts');
      expect(
        h.querySelector('[data-intro-visible]')!.getAttribute('aria-hidden')
      ).toBe('true');
      expect(h.querySelector('mat-icon')!.getAttribute('aria-hidden')).toBe(
        'true'
      );
    });

    it('keeps the visible heading text and icon exactly as before', () => {
      const visible = heading().querySelector('[data-intro-visible]')!;
      // the icon ligature name, then the title (Angular strips the whitespace between the two elements)
      expect(visible.textContent!.replace(/\s+/g, ' ').trim()).toBe(
        'keyboardAssessment Keyboard Shortcuts'
      );
      expect(heading().classList.contains('ksd-title')).toBe(true);
    });

    it('has eight shortcut rows, each ONE role=group that exposes exactly ONE text node', () => {
      expect(rows().length).toBe(8);
      for (const row of rows()) {
        expect(row.getAttribute('role')).toBe('group');
        const exposed = exposedDescendants(row);
        expect(exposed.length).toBe(1);
        expect(exposed[0]!.classList.contains('intro-exposed-text')).toBe(true);
        const visible = row.querySelector('[data-intro-visible]')!;
        expect(visible.getAttribute('aria-hidden')).toBe('true');
        expect(visible.querySelector('dt')).not.toBeNull();
        expect(visible.querySelector('dd')).not.toBeNull();
      }
    });

    it('announces each shortcut together with its description, in reading order', () => {
      expect(
        rows().map((r) => r.querySelector('.intro-exposed-text')!.textContent)
      ).toEqual([
        'Left arrow key, Previous Question',
        'Right arrow key, Next Question (once answered)',
        'Tab key, Move to the next control (options, pagination, Submit)',
        'Shift plus Tab keys, Move to the previous control',
        'Enter key, Activate the focused button or control',
        'Up arrow and Down arrow keys, Move between answer options while an option is focused',
        'Escape key, Exit Full Screen (Focus Change Recorded)',
        'Escape key, Close this dialog'
      ]);
    });

    it('every spoken phrase carries the visible description of its row (nothing is missing or invented)', () => {
      for (const row of rows()) {
        const spoken = row
          .querySelector('.intro-exposed-text')!
          .textContent!.replace(/\s+/g, '');
        expect(spoken).toContain(visibleSquash(row.querySelector('dd')!));
      }
    });

    it('keeps the visible rows as they were: keycaps with their labels, descriptions, flags and the "+" in Shift + Tab', () => {
      expect(kbds()).toEqual([
        '←',
        '→',
        'Tab',
        'Shift',
        'Tab',
        'Enter',
        '↑',
        '↓',
        'Esc',
        'Esc'
      ]);
      expect(root().querySelector('.ksd-plus')!.getAttribute('aria-hidden')).toBe('true');
      expect(root().querySelector('.ksd-flag')).not.toBeNull();
    });

    it('leaves the subtitle, the section headings and the notes as ordinary text, in reading order after the heading', () => {
      const before = (a: Element, b: Element): boolean =>
        (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
      const sectionHeadings = root().querySelectorAll('.ksd-section-heading');
      expect(sectionHeadings.length).toBe(5);
      expect(before(heading(), root().querySelector('#ksd-desc')!)).toBe(true);
      expect(before(root().querySelector('#ksd-desc')!, sectionHeadings[0]!)).toBe(true);
      expect(before(sectionHeadings[0]!, rows()[0]!)).toBe(true);
      // the subtitle, section headings and notes are not hidden from assistive technology and are not exposed-text overlays
      for (const el of [root().querySelector('#ksd-desc')!, ...Array.from(sectionHeadings), ...Array.from(root().querySelectorAll('.ksd-note'))]) {
        expect(el.closest('[aria-hidden="true"]')).toBeNull();
        expect(el.querySelector('.intro-exposed-text')).toBeNull();
      }
    });
  });

  describe('interview mode: heading-first exposure (the heading is alone in the accessibility tree when it is focused)', () => {
    const content = (): HTMLElement =>
      (fixture.nativeElement as HTMLElement).querySelector('mat-dialog-content')!;
    const actions = (): HTMLElement =>
      (fixture.nativeElement as HTMLElement).querySelector('mat-dialog-actions')!;
    const heading = (): HTMLElement =>
      (fixture.nativeElement as HTMLElement).querySelector('#ksd-title')!;
    const inertState = (): boolean[] => [
      content().hasAttribute('inert'),
      actions().hasAttribute('inert')
    ];
    const tick = (ms: number): void => {
      jest.advanceTimersByTime(ms);
      fixture.detectChanges();
    };

    beforeEach(async () => {
      jest.useFakeTimers();
      await setup({ mode: 'interview' });
    });
    afterEach(() => jest.useRealTimers());

    it('everything after the heading (the shortcuts and the Close button) is inert until the heading has been focused and settled; the heading never is', () => {
      expect(inertState()).toEqual([true, true]);
      expect(heading().closest('[inert]')).toBeNull();
      tick(KEYBOARD_SHORTCUTS_SETTLE_MS * 3); // no focus yet: still inert (before the 2 s fallback)
      expect(inertState()).toEqual([true, true]);
      heading().dispatchEvent(new FocusEvent('focus'));
      tick(KEYBOARD_SHORTCUTS_SETTLE_MS - 1);
      expect(inertState()).toEqual([true, true]);
      tick(1);
      expect(inertState()).toEqual([false, false]);
    });

    it('only the first focus starts the delay (a later focus never restarts or re-arms it)', () => {
      heading().dispatchEvent(new FocusEvent('focus'));
      tick(300);
      heading().dispatchEvent(new FocusEvent('focus'));
      tick(KEYBOARD_SHORTCUTS_SETTLE_MS - 300);
      expect(inertState()).toEqual([false, false]);
      heading().dispatchEvent(new FocusEvent('focus'));
      tick(KEYBOARD_SHORTCUTS_SETTLE_MS);
      expect(inertState()).toEqual([false, false]);
    });

    it('can never stay inert: if the heading is never focused the dialog is released after the fallback delay', () => {
      tick(KEYBOARD_SHORTCUTS_FALLBACK_MS - 1);
      expect(inertState()).toEqual([true, true]);
      tick(1);
      expect(inertState()).toEqual([false, false]);
    });

    it('destroyed while still settling: the timers are cancelled and nothing fires afterwards', () => {
      const instance = fixture.componentInstance;
      heading().dispatchEvent(new FocusEvent('focus'));
      fixture.destroy();
      expect(() => jest.advanceTimersByTime(KEYBOARD_SHORTCUTS_FALLBACK_MS * 2)).not.toThrow();
      expect(instance.settling()).toBe(true); // never released: the timers were cancelled
      expect(jest.getTimerCount()).toBe(0);
    });

    it('adds no announcement: releasing the delay changes no text node and adds no live region', () => {
      const exposed = Array.from(
        (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('.intro-exposed-text')
      );
      expect(exposed.length).toBe(9); // heading + eight rows
      const nodes = exposed.map((e) => e.firstChild);
      heading().dispatchEvent(new FocusEvent('focus'));
      tick(KEYBOARD_SHORTCUTS_SETTLE_MS);
      exposed.forEach((e, i) => expect(e.firstChild).toBe(nodes[i]));
      expect(
        (fixture.nativeElement as HTMLElement).querySelector('[aria-live], [role="alert"], [role="status"]')
      ).toBeNull();
    });
  });

  describe('topic quiz mode: the same Narrator treatment as Interview Mode (one exposed heading, one exposed phrase per row)', () => {
    const root = (): HTMLElement => fixture.nativeElement as HTMLElement;
    const heading = (): HTMLElement => root().querySelector('#ksd-title')!;
    const boxes = (): HTMLElement[] => Array.from(root().querySelectorAll<HTMLElement>('.ksd-row-box'));
    const exposedOf = (el: HTMLElement): Element[] =>
      Array.from(el.querySelectorAll('*')).filter((n) => n.closest('[aria-hidden="true"]') === null);

    beforeEach(async () => {
      await setup({ mode: 'quiz' }, true);
    });

    it('the heading is a programmatic focus target exposing exactly ONE text node: "Keyboard Shortcuts"', () => {
      const h = heading();
      expect(h.tagName).toBe('H2');
      expect(h.getAttribute('tabindex')).toBe('-1');
      const exposed = exposedOf(h);
      expect(exposed.length).toBe(1);
      expect(exposed[0]!.classList.contains('intro-exposed-text')).toBe(true);
      expect(exposed[0]!.textContent).toBe('Keyboard Shortcuts');
      expect(h.querySelector('[data-intro-visible]')!.getAttribute('aria-hidden')).toBe('true');
      expect(h.querySelector('[data-intro-visible]')!.textContent!.replace(/\s+/g, ' ').trim()).toBe('keyboardKeyboard Shortcuts');
    });

    it('has seven shortcut rows, each ONE role=group exposing ONE phrase, in reading order', () => {
      expect(boxes().length).toBe(7);
      for (const box of boxes()) {
        expect(box.getAttribute('role')).toBe('group');
        expect(exposedOf(box).length).toBe(1);
        expect(box.querySelector('[data-intro-visible]')!.getAttribute('aria-hidden')).toBe('true');
        expect(box.parentElement!.hasAttribute('role')).toBe(false);
      }
      expect(boxes().map((b) => b.querySelector('.intro-exposed-text')!.textContent)).toEqual([
        '1 key, Select option 1',
        '2 key, Select option 2',
        '3 key, Select option 3',
        '4 key, Select option 4',
        'Left arrow key, Previous Question',
        'Right arrow key, Next Question',
        'Escape key, Close dialog'
      ]);
    });

    it('every phrase carries the visible description of its row (nothing missing or invented)', () => {
      for (const box of boxes()) {
        const dd = box.querySelector('dd')!.cloneNode(true) as HTMLElement;
        dd.querySelectorAll('mat-icon').forEach((i) => i.remove());
        const spoken = box.querySelector('.intro-exposed-text')!.textContent!.replace(/\s+/g, '');
        expect(spoken).toContain(dd.textContent!.replace(/\s+/g, ''));
      }
    });

    it('keeps the Topic Quiz shortcut text, keycaps and sections exactly as before', () => {
      expect(kbds()).toEqual(['1', '2', '3', '4', '←', '→', 'Esc']);
      for (const t of ['Select option 1', 'Select option 4', 'Previous Question', 'Next Question', 'Close dialog', 'Number Keys', 'Navigation', 'General']) {
        expect(text()).toContain(t);
      }
      expect(text()).not.toContain('Full Screen');
      expect(root().querySelectorAll('.ksd-section-heading').length).toBe(3);
    });

    it('rows use the cover layout over a hugging group box, with the half-em width slack and keepLines; the last row is single-line', () => {
      const dirs = fixture.debugElement
        .queryAll(By.directive(IntroExposedTextDirective))
        .map((d) => d.injector.get(IntroExposedTextDirective));
      expect(dirs.length).toBe(8); // heading + seven rows
      expect(dirs.slice(1).map((d) => d.boxSlackEm())).toEqual([0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5]);
      expect(dirs.slice(1).every((d) => d.keepLines())).toBe(true);
      expect(dirs.map((d) => d.singleRow())).toEqual([true, false, false, false, false, false, false, true]);
      for (const box of boxes()) {
        const exposed = box.querySelector('.intro-exposed-text')!;
        expect(exposed.getAttribute('exposedtextmode')).toBe('cover');
        expect(exposed.getAttribute('exposedtextbox')).toBe('group');
        expect(box.querySelectorAll('[data-intro-font-ref]').length).toBe(1);
      }
    });

    it('heading-first exposure: the shortcuts and the Close button are inert until the heading has been focused and settled', () => {
      jest.useFakeTimers();
      const content = root().querySelector('mat-dialog-content')!;
      const actions = root().querySelector('mat-dialog-actions')!;
      expect([content.hasAttribute('inert'), actions.hasAttribute('inert')]).toEqual([true, true]);
      expect(heading().closest('[inert]')).toBeNull();
      heading().dispatchEvent(new FocusEvent('focus'));
      jest.advanceTimersByTime(KEYBOARD_SHORTCUTS_SETTLE_MS - 1);
      fixture.detectChanges();
      expect(content.hasAttribute('inert')).toBe(true);
      jest.advanceTimersByTime(1);
      fixture.detectChanges();
      expect([content.hasAttribute('inert'), actions.hasAttribute('inert')]).toEqual([false, false]);
      jest.useRealTimers();
    });

    it('the rows (never the heading) are re-measured once the dialog is open', () => {
      const dirs = fixture.debugElement
        .queryAll(By.directive(IntroExposedTextDirective))
        .map((d) => d.injector.get(IntroExposedTextDirective));
      const spies = dirs.map((d) => jest.spyOn(d, 'refit'));
      opened.next();
      expect(spies[0]!.mock.calls.length).toBe(0);
      expect(spies.slice(1).map((sp) => sp.mock.calls.length)).toEqual([1, 1, 1, 1, 1, 1, 1]);
    });

    it('the Topic Quiz header opens it with the heading as the initial focus, named by it, with no aria-describedby and focus restoration', () => {
      const header = readFileSync(
        join(process.cwd(), 'src/app/features/topic-quiz/session/pages/quiz/quiz-header/quiz-header.component.ts'),
        'utf8'
      ).replace(/\r\n/g, '\n');
      const open = /this\.dialog\.open\(KeyboardShortcutsDialogComponent, \{[\s\S]*?\n    \}\);/.exec(header)![0];
      expect(open).toContain("autoFocus: 'first-heading'");
      expect(open).toContain('restoreFocus: true');
      expect(open).toContain("ariaLabelledBy: 'ksd-title'");
      expect(open).toContain("panelClass: 'keyboard-shortcuts-dialog'");
      expect(open).not.toContain('ariaDescribedBy');
      expect(open).not.toContain('Interview');
    });

    it('keeps the Close button (the single mat-dialog-close action)', () => {
      const close = root().querySelectorAll('mat-dialog-actions button');
      expect(close.length).toBe(1);
      expect(close[0]!.textContent!.trim()).toBe('Close');
    });
  });

  describe('interview mode: the shortcut rows use the "cover" layout over the whole row', () => {
    // The layout itself needs a real browser (jsdom has no layout), so this pins the configuration that selects it. "justify" (one
    // line scaled to the row height, very tight letter-spacing for the long phrases) did not give complete rectangles; "cover"
    // lays the phrase out as it wraps on screen and spreads the lines over the whole row box.
    beforeEach(async () => {
      await setup({ mode: 'interview' });
    });
    const rowEls = (): HTMLElement[] =>
      Array.from(
        (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('.ksd-row-box')
      );

    it('every row exposes its phrase in cover mode over the whole row (group box), never justify', () => {
      expect(rowEls().length).toBe(8);
      rowEls().forEach((row, i) => {
        const exposed = row.querySelector('.intro-exposed-text')!;
        expect(exposed.getAttribute('exposedtextmode')).toBe('cover');
        expect(exposed.getAttribute('exposedtextbox')).toBe('group');
        // only the last row ("Esc - Close this dialog") exposes a single line; the others spread two or more over the row
        expect(exposed.hasAttribute('exposedsinglerow')).toBe(i === 7);
      });
    });

    it('each row has exactly one font / width reference: the WHOLE visible row (so the phrase is wrapped at the row width, like the working multiline groups), not the narrower description', () => {
      for (const row of rowEls()) {
        const refs = row.querySelectorAll('[data-intro-font-ref]');
        expect(refs.length).toBe(1);
        const ref = refs[0] as HTMLElement;
        expect(ref.classList.contains('ksd-row-visible')).toBe(true);
        expect(ref.hasAttribute('data-intro-visible')).toBe(true);
        expect(ref.getAttribute('aria-hidden')).toBe('true');
        expect(ref.querySelector('dt')).not.toBeNull(); // it contains the keycaps ...
        expect(ref.querySelector('dd')).not.toBeNull(); // ... and the description
        expect(row.querySelector('dd')!.hasAttribute('data-intro-font-ref')).toBe(false);
      }
    });

    it('the exposed phrase is justified edge to edge on every line (inter-character), as in the Interview Review option rows', () => {
      const scss = readFileSync(
        join(
          process.cwd(),
          'src/app/shared/ui/keyboard-shortcuts-dialog/keyboard-shortcuts-dialog.component.scss'
        ),
        'utf8'
      ).replace(/\r\n/g, '\n');
      const rule = /\.ksd-row-box > \.intro-exposed-text\s*\{([^}]*)\}/.exec(
        scss
      )![1]!;
      expect(rule).toContain('text-align: justify !important');
      expect(rule).toContain('text-align-last: justify !important');
      expect(rule).toContain('text-justify: inter-character');
    });

    it('the Narrator group is an inner box that holds exactly the visible row and the exposed text; the outer row is a plain layout wrapper', () => {
      for (const box of rowEls()) {
        const outer = box.parentElement!;
        expect(outer.classList.contains('ksd-row')).toBe(true);
        expect(outer.hasAttribute('role')).toBe(false); // no nested groups
        expect(outer.children.length).toBe(1);
        expect(Array.from(box.children).map((c) => c.classList.contains('ksd-row-visible') || c.classList.contains('intro-exposed-text'))).toEqual([true, true]);
        expect(box.getAttribute('role')).toBe('group');
      }
    });

    it('the group box hugs the visible content: fit-content wide, no padding, the row padding stays on the outer wrapper', () => {
      const scss = readFileSync(
        join(
          process.cwd(),
          'src/app/shared/ui/keyboard-shortcuts-dialog/keyboard-shortcuts-dialog.component.scss'
        ),
        'utf8'
      ).replace(/\r\n/g, '\n');
      const box = /(?:^|\n)\.ksd-row-box\s*\{([^}]*)\}/.exec(scss)![1]!;
      expect(box).toContain('position: relative');
      expect(box).toContain('width: fit-content');
      expect(box).toContain('max-width: 100%');
      expect(box).not.toMatch(/padding|margin/);
      // the outer row still carries the spacing between rows (unchanged from before)
      expect(scss).toMatch(/\.ksd-shortcuts \{[\s\S]*?\.ksd-row \{[^}]*padding: 5px 0;/);
    });

    describe('re-measured from the visible content once the dialog is fully open (Material scales it in from 80%)', () => {
      const directives = (): IntroExposedTextDirective[] =>
        fixture.debugElement
          .queryAll(By.directive(IntroExposedTextDirective))
          .map((d) => d.injector.get(IntroExposedTextDirective));

      beforeEach(async () => {
        await setup({ mode: 'interview' }, true);
      });

      it('re-fits exactly the eight shortcut rows when the open animation has finished, never the heading', () => {
        const all = directives();
        expect(all.length).toBe(9); // heading + eight rows
        const spies = all.map((d) => jest.spyOn(d, 'refit'));
        expect(spies.every((s) => s.mock.calls.length === 0)).toBe(true); // nothing before it opens
        opened.next();
        expect(spies[0]!.mock.calls.length).toBe(0); // the heading: focused and being read, not rewritten
        expect(spies.slice(1).map((s) => s.mock.calls.length)).toEqual([1, 1, 1, 1, 1, 1, 1, 1]);
      });

      it('re-fits only once (the dialog opens once) and never after the dialog is destroyed', async () => {
        const spies = directives().map((d) => jest.spyOn(d, 'refit'));
        opened.next();
        opened.next();
        expect(spies.slice(1).every((s) => s.mock.calls.length === 1)).toBe(true);

        // a fresh dialog, destroyed BEFORE its open animation finishes: the late event must not reach the destroyed rows
        await setup({ mode: 'interview' }, true);
        const late = directives().map((d) => jest.spyOn(d, 'refit'));
        fixture.destroy();
        opened.next();
        expect(late.every((s) => s.mock.calls.length === 0)).toBe(true);
      });

      it('the rows are still inert when they are re-fitted (their rewritten text is not in the accessibility tree)', () => {
        const content = (fixture.nativeElement as HTMLElement).querySelector('mat-dialog-content')!;
        let inertAtRefit: boolean | null = null;
        jest.spyOn(directives()[1]!, 'refit').mockImplementation(() => {
          inertAtRefit = content.hasAttribute('inert');
        });
        opened.next();
        expect(inertAtRefit).toBe(true);
      });
    });

    it('re-fitting is a no-op for the fit result when nothing is measurable (no layout in jsdom) and never throws', async () => {
      await setup({ mode: 'interview' }, true);
      expect(() => opened.next()).not.toThrow();
      expect(() =>
        fixture.debugElement
          .queryAll(By.directive(IntroExposedTextDirective))
          .forEach((d) => d.injector.get(IntroExposedTextDirective).refit())
      ).not.toThrow();
    });

    it('the shortcut rows (not the heading) ask for half an em of room on the right of their group box; the directive default is none', () => {
      const dirs = fixture.debugElement
        .queryAll(By.directive(IntroExposedTextDirective))
        .map((d) => d.injector.get(IntroExposedTextDirective));
      expect(dirs.length).toBe(9);
      expect(dirs[0]!.boxSlackEm()).toBe(0); // the heading
      expect(dirs.slice(1).map((d) => d.boxSlackEm())).toEqual([0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5]);
    });

    it('only the Up/Down arrows row asks for extra height (a quarter em above and below); every other row and the heading do not', () => {
      const dirs = fixture.debugElement
        .queryAll(By.directive(IntroExposedTextDirective))
        .map((d) => d.injector.get(IntroExposedTextDirective));
      // heading first, then the rows in reading order: previous, next, tab, shift+tab, enter, OPTIONS (index 6), escape, close
      expect(dirs.map((d) => d.boxSlackYEm())).toEqual([0, 0, 0, 0, 0, 0, 0.25, 0, 0]);
    });

    it('every shortcut row keeps its lines (the scaled text may never wrap into an extra line); the heading does not need it', () => {
      const dirs = fixture.debugElement
        .queryAll(By.directive(IntroExposedTextDirective))
        .map((d) => d.injector.get(IntroExposedTextDirective));
      expect(dirs.map((d) => d.keepLines())).toEqual([false, true, true, true, true, true, true, true, true]);
    });

    it('only the "Esc - Close this dialog" row exposes ONE line (its second exposed line reached below the row); every other row keeps its layout', () => {
      const dirs = fixture.debugElement
        .queryAll(By.directive(IntroExposedTextDirective))
        .map((d) => d.injector.get(IntroExposedTextDirective));
      // the heading is single-row already; the rows in reading order: previous, next, tab, shift+tab, enter, options, escape, CLOSE
      expect(dirs.map((d) => d.singleRow())).toEqual([true, false, false, false, false, false, false, false, true]);
    });

    describe('the heading is measured at full size: the dialog takes the scale off its own surface in the first render hook', () => {
      const withSurface = async (data: KeyboardShortcutsDialogData): Promise<{ surface: HTMLElement; fx: ComponentFixture<KeyboardShortcutsDialogComponent> }> => {
        TestBed.resetTestingModule();
        await TestBed.configureTestingModule({
          imports: [KeyboardShortcutsDialogComponent],
          providers: [{ provide: MAT_DIALOG_DATA, useValue: data }]
        }).compileComponents();
        const fx = TestBed.createComponent(KeyboardShortcutsDialogComponent);
        const surface = document.createElement('div');
        surface.className = 'mat-mdc-dialog-surface';
        surface.style.transform = 'scale(0.8)';
        document.body.appendChild(surface);
        surface.appendChild(fx.nativeElement); // like the CDK: the component lives inside the dialog surface
        return { surface, fx };
      };

      it('Interview Mode: transform and transition are cleared on its own surface before the first measure', async () => {
        const { surface, fx } = await withSurface({ mode: 'interview' });
        expect(surface.style.transform).toBe('scale(0.8)'); // before the first render
        fx.detectChanges();
        TestBed.inject(ApplicationRef).tick();
        expect(surface.style.transform).toBe('none');
        expect(surface.style.transition).toBe('none');
        fx.destroy();
        surface.remove();
      });

      it('Topic Quiz mode: the same, its own surface is cleared before the heading is measured', async () => {
        const { surface, fx } = await withSurface({ mode: 'quiz' });
        fx.detectChanges();
        TestBed.inject(ApplicationRef).tick();
        expect(surface.style.transform).toBe('none');
        expect(surface.style.transition).toBe('none');
        fx.destroy();
        surface.remove();
      });

      it('does nothing (and does not throw) outside a dialog surface', async () => {
        await setup({ mode: 'interview' });
        expect(() => TestBed.inject(ApplicationRef).tick()).not.toThrow();
      });

      it('leaves the global styles alone', () => {
        const styles = readFileSync(join(process.cwd(), 'src/styles.scss'), 'utf8');
        expect(styles).not.toContain('keyboard-shortcuts-dialog--interview');
      });
    });

    it('the heading keeps its single-row cover layout', () => {
      const exposed = (fixture.nativeElement as HTMLElement).querySelector(
        '#ksd-title .intro-exposed-text'
      )!;
      expect(exposed.getAttribute('exposedtextmode')).toBe('cover');
      expect(exposed.hasAttribute('exposedsinglerow')).toBe(true);
    });
  });
});
