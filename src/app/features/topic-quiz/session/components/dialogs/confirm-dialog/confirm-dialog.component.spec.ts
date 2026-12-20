import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ApplicationRef } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';

import {
  CONFIRM_DIALOG_FALLBACK_MS,
  CONFIRM_DIALOG_SETTLE_MS,
  ConfirmDialogComponent,
  ConfirmDialogData
} from './confirm-dialog.component';

/**
 * The themed confirmation dialog (today: "Restart the quiz?" in Topic Quiz). Narrator: the heading is the initial focus and exposes ONE
 * text node, the message is ONE exposed phrase, and the message and the buttons are inert until the heading has settled (heading-first
 * exposure; see docs/accessibility/dialog-heading-first-exposure.md). Its text, buttons and results are unchanged.
 */
const RESTART: ConfirmDialogData = {
  title: 'Restart the quiz?',
  message: 'Your progress will be lost.',
  confirmText: 'Restart',
  cancelText: 'Cancel',
  confirmColor: 'warn'
};

describe('ConfirmDialogComponent', () => {
  let fixture: ComponentFixture<ConfirmDialogComponent>;
  let close: jest.Mock;
  const root = (): HTMLElement => fixture.nativeElement as HTMLElement;
  const heading = (): HTMLElement => root().querySelector('h2')!;
  const content = (): HTMLElement => root().querySelector('mat-dialog-content')!;
  const actions = (): HTMLElement => root().querySelector('mat-dialog-actions')!;
  const inert = (): boolean[] => [content().hasAttribute('inert'), actions().hasAttribute('inert')];
  const tick = (ms: number): void => {
    jest.advanceTimersByTime(ms);
    fixture.detectChanges();
  };
  const exposedOf = (el: Element): Element[] =>
    Array.from(el.querySelectorAll('*')).filter((n) => n.closest('[aria-hidden="true"]') === null);

  async function setup(data: ConfirmDialogData = RESTART): Promise<void> {
    TestBed.resetTestingModule();
    close = jest.fn();
    await TestBed.configureTestingModule({
      imports: [ConfirmDialogComponent],
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: data },
        { provide: MatDialogRef, useValue: { close } }
      ]
    }).compileComponents();
    fixture = TestBed.createComponent(ConfirmDialogComponent);
    fixture.detectChanges();
  }

  beforeEach(async () => {
    jest.useFakeTimers();
    await setup();
  });
  afterEach(() => jest.useRealTimers());

  describe('the heading', () => {
    it('is a programmatic focus target (tabindex -1, not a Tab stop) exposing exactly ONE text node: "Restart the quiz?"', () => {
      expect(heading().getAttribute('tabindex')).toBe('-1');
      const exposed = exposedOf(heading());
      expect(exposed.length).toBe(1);
      expect(exposed[0]!.classList.contains('intro-exposed-text')).toBe(true);
      expect(exposed[0]!.textContent).toBe('Restart the quiz?');
    });

    it('keeps the visible heading text, hidden from assistive technology, in the single-row cover layout', () => {
      const visible = heading().querySelector('[data-intro-visible]')!;
      expect(visible.getAttribute('aria-hidden')).toBe('true');
      expect(visible.textContent!.trim()).toBe('Restart the quiz?');
      const exposed = heading().querySelector('.intro-exposed-text')!;
      expect(exposed.getAttribute('exposedtextmode')).toBe('cover');
      expect(exposed.hasAttribute('exposedsinglerow')).toBe(true);
      expect(heading().querySelectorAll('[data-intro-font-ref]').length).toBe(1);
    });

    it('the heading visible span stays INLINE (a block one pushes the heading below the Material title pseudo-element and makes it taller)', () => {
      const visible = heading().querySelector('[data-intro-visible]') as HTMLElement;
      expect(visible.classList.contains('confirm-visible')).toBe(false);
      expect(visible.classList.contains('confirm-message-visible')).toBe(false);
      const styles = readFileSync(
        join(process.cwd(), 'src/app/features/topic-quiz/session/components/dialogs/confirm-dialog/confirm-dialog.component.ts'),
        'utf8'
      );
      expect(styles).toMatch(/\.confirm-message-visible\s*\{\s*display:\s*block;\s*\}/);
      expect(styles).not.toMatch(/\.confirm-visible\s*\{/);
    });

    it('the focused h2 is separate from the layout box that carries Material title spacing, and is the labelled heading', () => {
      const box = root().querySelector('.confirm-title-box')!;
      expect(box.tagName).toBe('DIV');
      expect(box.hasAttribute('tabindex')).toBe(false);
      expect(box.classList.contains('mat-mdc-dialog-title')).toBe(true);
      expect(heading().parentElement).toBe(box);
      expect(heading().id).toBe('confirm-dialog-title');
      expect(box.querySelectorAll('h2').length).toBe(1);
      const styles = readFileSync(join(process.cwd(), 'src/app/features/topic-quiz/session/components/dialogs/confirm-dialog/confirm-dialog.component.ts'), 'utf8');
      expect(styles).toMatch(/\.confirm-title\s*\{[^}]*display:\s*inline-block;[^}]*margin:\s*0;[^}]*padding:\s*0;[^}]*line-height:\s*22px/);
    });

    it('falls back to "Are you sure?" when no title is given', async () => {
      await setup({ message: 'Sure?' });
      expect(heading().querySelector('.intro-exposed-text')!.textContent).toBe('Are you sure?');
    });
  });

  describe('the message', () => {
    it('is ONE exposed phrase with the visible text hidden from assistive technology', () => {
      const p = root().querySelector('.confirm-message-text')!;
      const exposed = exposedOf(p);
      expect(exposed.length).toBe(1);
      expect(exposed[0]!.classList.contains('intro-exposed-text')).toBe(true);
      expect(exposed[0]!.textContent).toBe('Your progress will be lost.');
      const visible = p.querySelector('[data-intro-visible]')!;
      expect(visible.getAttribute('aria-hidden')).toBe('true');
      expect(visible.textContent!.trim()).toBe('Your progress will be lost.');
    });

    it('uses the cover layout over its own paragraph, never losing a line (exposedKeepLines)', () => {
      const exposed = root().querySelector('.confirm-message-text .intro-exposed-text')!;
      expect(exposed.getAttribute('exposedtextmode')).toBe('cover');
      expect(exposed.hasAttribute('exposedkeeplines')).toBe(true);
      expect(exposed.hasAttribute('exposedsinglerow')).toBe(false);
    });
  });

  describe('heading-first exposure', () => {
    it('the message and the buttons are inert until the heading has been focused and settled; the heading never is', () => {
      expect(inert()).toEqual([true, true]);
      expect(heading().closest('[inert]')).toBeNull();
      tick(CONFIRM_DIALOG_SETTLE_MS * 3); // no focus yet: still inert (before the 2 s fallback)
      expect(inert()).toEqual([true, true]);
      heading().dispatchEvent(new FocusEvent('focus'));
      tick(CONFIRM_DIALOG_SETTLE_MS - 1);
      expect(inert()).toEqual([true, true]);
      tick(1);
      expect(inert()).toEqual([false, false]);
    });

    it('only the first focus starts the delay', () => {
      heading().dispatchEvent(new FocusEvent('focus'));
      tick(300);
      heading().dispatchEvent(new FocusEvent('focus'));
      tick(CONFIRM_DIALOG_SETTLE_MS - 300);
      expect(inert()).toEqual([false, false]);
    });

    it('can never stay inert: without a heading focus it is released after the fallback delay', () => {
      tick(CONFIRM_DIALOG_FALLBACK_MS - 1);
      expect(inert()).toEqual([true, true]);
      tick(1);
      expect(inert()).toEqual([false, false]);
    });

    it('destroyed while settling: the timers are cancelled and nothing fires afterwards', () => {
      const instance = fixture.componentInstance;
      heading().dispatchEvent(new FocusEvent('focus'));
      fixture.destroy();
      expect(() => jest.advanceTimersByTime(CONFIRM_DIALOG_FALLBACK_MS * 2)).not.toThrow();
      expect(instance.settling()).toBe(true);
      expect(jest.getTimerCount()).toBe(0);
    });

    it('adds no announcement: releasing changes no text node and adds no live region', () => {
      const nodes = Array.from(root().querySelectorAll('.intro-exposed-text')).map((e) => e.firstChild);
      heading().dispatchEvent(new FocusEvent('focus'));
      tick(CONFIRM_DIALOG_SETTLE_MS);
      Array.from(root().querySelectorAll('.intro-exposed-text')).forEach((e, i) => expect(e.firstChild).toBe(nodes[i]));
      expect(root().querySelector('[aria-live], [role="alert"], [role="status"]')).toBeNull();
    });
  });

  describe('buttons and results are unchanged', () => {
    it('has Cancel and Restart in that order, each closing with its own result', () => {
      const buttons = Array.from(root().querySelectorAll('button'));
      expect(buttons.map((b) => b.textContent!.trim())).toEqual(['Cancel', 'Restart']);
      buttons[0]!.click();
      expect(close).toHaveBeenLastCalledWith(false);
      buttons[1]!.click();
      expect(close).toHaveBeenLastCalledWith(true);
    });

    it('the Restart button keeps the warn colour, and the defaults are Cancel / Confirm / warn', async () => {
      expect(root().querySelector('button.mat-warn')).not.toBeNull();
      await setup({ message: 'x' });
      expect(Array.from(root().querySelectorAll('button')).map((b) => b.textContent!.trim())).toEqual(['Cancel', 'Confirm']);
    });

    it('reading order: heading, message, then the buttons', () => {
      const order = Array.from(root().querySelectorAll('h2, .confirm-message-text, button')).map((n) => n.tagName);
      expect(order).toEqual(['H2', 'P', 'BUTTON', 'BUTTON']);
    });
  });

  describe('Material scale-in (the exposed texts are measured in the first render)', () => {
    it('takes the scale and the transition off ITS OWN dialog surface in the first render hook', async () => {
      TestBed.resetTestingModule();
      await TestBed.configureTestingModule({
        imports: [ConfirmDialogComponent],
        providers: [
          { provide: MAT_DIALOG_DATA, useValue: RESTART },
          { provide: MatDialogRef, useValue: { close: jest.fn() } }
        ]
      }).compileComponents();
      const fx = TestBed.createComponent(ConfirmDialogComponent);
      const surface = document.createElement('div');
      surface.className = 'mat-mdc-dialog-surface';
      surface.style.transform = 'scale(0.8)';
      document.body.appendChild(surface);
      surface.appendChild(fx.nativeElement);
      expect(surface.style.transform).toBe('scale(0.8)');
      fx.detectChanges();
      TestBed.inject(ApplicationRef).tick();
      expect(surface.style.transform).toBe('none');
      expect(surface.style.transition).toBe('none');
      fx.destroy();
      surface.remove();
    });

    it('does nothing (and does not throw) outside a dialog surface', () => {
      expect(() => TestBed.inject(ApplicationRef).tick()).not.toThrow();
    });
  });

  describe('how the Restart Quiz button opens it (pinned in the source)', () => {
    const src = readFileSync(
      join(process.cwd(), 'src/app/features/topic-quiz/session/pages/quiz/quiz.component.ts'),
      'utf8'
    ).replace(/\r\n/g, '\n');
    const open = /restartQuiz\(\): void \{[\s\S]*?this\.dialog\.open<[\s\S]*?\}\);\n/.exec(src)![0];

    it('focuses the heading, restores focus to the opener, and keeps the panel, width and data', () => {
      expect(open).toContain("autoFocus: 'first-heading'");
      expect(open).toContain('restoreFocus: true');
      expect(open).toContain("ariaLabelledBy: 'confirm-dialog-title'");
      expect(open).toContain("panelClass: 'themed-confirm-dialog'");
      expect(open).toContain("width: '360px'");
      expect(open).toContain("title: 'Restart the quiz?'");
      expect(open).toContain("message: 'Your progress will be lost.'");
      expect(open).toContain("confirmText: 'Restart'");
    });

    it('still restarts only when the dialog is confirmed', () => {
      const method = /restartQuiz\(\): void \{[\s\S]*?\n  \}\n/.exec(src)![0];
      expect(method).toContain('if (!confirmed) return;');
      expect(method).toContain('this.quizService.startNewAttempt();');
      expect(method).toContain('this.quizSetupService.restartQuiz(this);');
    });
  });
});
