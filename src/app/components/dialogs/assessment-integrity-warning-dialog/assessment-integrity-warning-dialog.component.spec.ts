import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ApplicationRef } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialogRef } from '@angular/material/dialog';

import {
  AssessmentIntegrityWarningDialogComponent,
  INTEGRITY_WARNING_FALLBACK_MS,
  INTEGRITY_WARNING_SETTLE_MS
} from './assessment-integrity-warning-dialog.component';

/**
 * Interview Mode "Assessment focus lost" dialog, Narrator: the heading is the initial focus, exposes ONE text node, and the message
 * and the button are inert until it has settled (heading-first exposure; see docs/accessibility/dialog-heading-first-exposure.md).
 * Its text, its single button and its close behaviour are unchanged.
 */
describe('AssessmentIntegrityWarningDialogComponent', () => {
  let fixture: ComponentFixture<AssessmentIntegrityWarningDialogComponent>;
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

  beforeEach(async () => {
    jest.useFakeTimers();
    close = jest.fn();
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [AssessmentIntegrityWarningDialogComponent],
      providers: [{ provide: MatDialogRef, useValue: { close } }]
    }).compileComponents();
    fixture = TestBed.createComponent(AssessmentIntegrityWarningDialogComponent);
    fixture.detectChanges();
  });

  afterEach(() => jest.useRealTimers());

  describe('the heading', () => {
    it('is a programmatic focus target (tabindex -1, not a Tab stop) that exposes exactly ONE text node: "Assessment focus lost"', () => {
      const h = heading();
      expect(h.hasAttribute('mat-dialog-title') || h.classList.contains('mat-mdc-dialog-title')).toBe(true);
      expect(h.getAttribute('tabindex')).toBe('-1');
      const exposed = Array.from(h.querySelectorAll('*')).filter((n) => n.closest('[aria-hidden="true"]') === null);
      expect(exposed.length).toBe(1);
      expect(exposed[0]!.classList.contains('intro-exposed-text')).toBe(true);
      expect(exposed[0]!.textContent).toBe('Assessment focus lost');
    });

    it('keeps the visible text exactly as before, hidden from assistive technology', () => {
      const visible = heading().querySelector('[data-intro-visible]')!;
      expect(visible.getAttribute('aria-hidden')).toBe('true');
      expect(visible.textContent!.trim()).toBe('Assessment focus lost');
    });

    it('is the single-row cover layout over the visible heading', () => {
      const exposed = heading().querySelector('.intro-exposed-text')!;
      expect(exposed.getAttribute('exposedtextmode')).toBe('cover');
      expect(exposed.hasAttribute('exposedsinglerow')).toBe(true);
      expect(heading().querySelectorAll('[data-intro-font-ref]').length).toBe(1);
    });

    it('is never inert itself', () => {
      expect(heading().closest('[inert]')).toBeNull();
    });
  });

  describe('heading-first exposure', () => {
    it('the message and the button are inert until the heading has been focused and settled', () => {
      expect(inert()).toEqual([true, true]);
      tick(INTEGRITY_WARNING_SETTLE_MS * 3); // no focus yet: still inert (before the 2 s fallback)
      expect(inert()).toEqual([true, true]);
      heading().dispatchEvent(new FocusEvent('focus'));
      tick(INTEGRITY_WARNING_SETTLE_MS - 1);
      expect(inert()).toEqual([true, true]);
      tick(1);
      expect(inert()).toEqual([false, false]);
    });

    it('only the first focus starts the delay', () => {
      heading().dispatchEvent(new FocusEvent('focus'));
      tick(300);
      heading().dispatchEvent(new FocusEvent('focus'));
      tick(INTEGRITY_WARNING_SETTLE_MS - 300);
      expect(inert()).toEqual([false, false]);
    });

    it('can never stay inert: without a heading focus it is released after the fallback delay', () => {
      tick(INTEGRITY_WARNING_FALLBACK_MS - 1);
      expect(inert()).toEqual([true, true]);
      tick(1);
      expect(inert()).toEqual([false, false]);
    });

    it('destroyed while settling: the timers are cancelled and nothing fires afterwards', () => {
      const instance = fixture.componentInstance;
      heading().dispatchEvent(new FocusEvent('focus'));
      fixture.destroy();
      expect(() => jest.advanceTimersByTime(INTEGRITY_WARNING_FALLBACK_MS * 2)).not.toThrow();
      expect(instance.settling()).toBe(true);
      expect(jest.getTimerCount()).toBe(0);
    });

    it('adds no announcement: releasing changes no text node and adds no live region', () => {
      const exposed = heading().querySelector('.intro-exposed-text')!;
      const node = exposed.firstChild;
      heading().dispatchEvent(new FocusEvent('focus'));
      tick(INTEGRITY_WARNING_SETTLE_MS);
      expect(exposed.firstChild).toBe(node);
      expect(root().querySelector('[aria-live], [role="alert"], [role="status"]')).toBeNull();
    });
  });

  describe('unchanged content and behaviour', () => {
    it('keeps the message text', () => {
      expect(root().querySelector('.aiw-message')!.textContent!.replace(/\s+/g, ' ').trim()).toBe(
        'This assessment is intended to be completed without external resources. Leaving the assessment may be recorded.'
      );
    });

    it('has the single "Return to Assessment" button, which closes the dialog', () => {
      const buttons = root().querySelectorAll('button');
      expect(buttons.length).toBe(1);
      expect(buttons[0]!.textContent!.trim()).toBe('Return to Assessment');
      buttons[0]!.click();
      expect(close).toHaveBeenCalledTimes(1);
    });

    it('reading order: heading, message, button', () => {
      const order = Array.from(root().querySelectorAll('h2, .aiw-message, button'));
      expect(order.map((n) => n.tagName)).toEqual(['H2', 'P', 'BUTTON']);
    });
  });

  describe('no scale while the exposed heading is measured (Material scales its surface in from 80%)', () => {
    const surfaceFixture = async (): Promise<{ surface: HTMLElement; fx: ComponentFixture<AssessmentIntegrityWarningDialogComponent> }> => {
      TestBed.resetTestingModule();
      await TestBed.configureTestingModule({
        imports: [AssessmentIntegrityWarningDialogComponent],
        providers: [{ provide: MatDialogRef, useValue: { close } }]
      }).compileComponents();
      const fx = TestBed.createComponent(AssessmentIntegrityWarningDialogComponent);
      const surface = document.createElement('div');
      surface.className = 'mat-mdc-dialog-surface';
      surface.style.transform = 'scale(0.8)';
      document.body.appendChild(surface);
      surface.appendChild(fx.nativeElement); // like the CDK: the component lives inside the dialog surface
      return { surface, fx };
    };

    it('takes the scale and the transition off ITS OWN dialog surface in the first render hook', async () => {
      const { surface, fx } = await surfaceFixture();
      expect(surface.style.transform).toBe('scale(0.8)'); // before the first render
      fx.detectChanges();
      TestBed.inject(ApplicationRef).tick();
      expect(surface.style.transform).toBe('none');
      expect(surface.style.transition).toBe('none');
      fx.destroy();
      surface.remove();
    });

    it('does nothing (and does not throw) when it is not inside a dialog surface', () => {
      expect(heading().closest('.mat-mdc-dialog-surface')).toBeNull();
      expect(() => TestBed.inject(ApplicationRef).tick()).not.toThrow();
    });

    it('leaves the global styles alone: no rule of this dialog carries a transform', () => {
      const styles = readFileSync(join(process.cwd(), 'src/styles.scss'), 'utf8');
      expect(styles).not.toContain('assessment-integrity-warning-dialog');
    });
  });

});
