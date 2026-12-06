import { Component, ElementRef, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import type { InterviewSubmitDialogData } from './interview-submit-dialog.component';
import {
  InterviewSubmitConfirmationComponent,
  SUBMIT_DIALOG_SETTLE_MS
} from './interview-submit-confirmation.component';
import { spokenTimeRemaining } from './interview-submit-spoken';

const DATA: InterviewSubmitDialogData = {
  answered: 7,
  unanswered: 3,
  timeRemaining: '12:30',
  markedCount: 0
};

@Component({
  standalone: true,
  imports: [InterviewSubmitConfirmationComponent],
  template: `<button id="opener" type="button">Submit Assessment</button><aqp-interview-submit-confirmation (closed)="results.push($event)" />`
})
class HostComponent {
  readonly results: boolean[] = [];
  readonly confirmation = viewChild.required(
    InterviewSubmitConfirmationComponent
  );
  readonly ref = viewChild.required(InterviewSubmitConfirmationComponent, {
    read: ElementRef
  });
}

describe('InterviewSubmitConfirmationComponent (W3C-style plain-div modal)', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;
  let el: HTMLElement;

  const q = <T extends HTMLElement>(sel: string): T =>
    el.querySelector(sel) as T;
  const card = (): HTMLElement => q('.isc-card');
  const isOpen = (): boolean => !card().classList.contains('closed');

  /** Opens the dialog and lets the render hook that focuses the heading run. */
  async function open(
    data: Partial<InterviewSubmitDialogData> = {}
  ): Promise<void> {
    q<HTMLButtonElement>('#opener').focus();
    host.confirmation().open({ ...DATA, ...data });
    for (let i = 0; i < 3; i++) {
      fixture.detectChanges();
      await fixture.whenStable();
    }
  }

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [HostComponent] });
    fixture = TestBed.createComponent(HostComponent);
    document.body.appendChild(fixture.nativeElement);
    host = fixture.componentInstance;
    el = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.destroy();
    fixture.nativeElement.remove();
  });

  describe('structure', () => {
    it('is a plain div with role=dialog and aria-modal, named by its heading, with no inert or aria-hidden', async () => {
      const c = card();
      expect(c.tagName).toBe('DIV');
      expect(c.getAttribute('role')).toBe('dialog');
      expect(c.getAttribute('aria-modal')).toBe('true');
      expect(c.getAttribute('aria-labelledby')).toBe('submit-dialog-title');
      expect(c.hasAttribute('aria-label')).toBe(false);
      expect(el.querySelector('dialog')).toBeNull();
    });

    it('has the exposed-text h2 as the first item inside the content container, named by it', () => {
      const h = q('h2');
      expect(h.id).toBe('submit-dialog-title');
      expect(h.getAttribute('tabindex')).toBe('-1');
      expect(h.hasAttribute('aria-label')).toBe(false);
      expect(q('#submit-dialog-content').firstElementChild).toBe(h);
      expect(
        h.querySelector('[data-intro-visible]')?.getAttribute('aria-hidden')
      ).toBe('true');
      const exposed = h.querySelectorAll('.intro-exposed-text');
      expect(exposed.length).toBe(1);
      expect(exposed[0].textContent).toBe('Submit Assessment?');
      expect(exposed[0].getAttribute('exposedtextmode')).toBe('cover');
      expect(exposed[0].hasAttribute('exposedsinglerow')).toBe(true);
    });

    it('is mounted and fitted while closed, but inert and invisible, and becomes accessible when opened', async () => {
      expect(isOpen()).toBe(false);
      expect(q('h2 .intro-exposed-text').textContent).toBe(
        'Submit Assessment?'
      );
      expect(q('.isc-backdrop').classList.contains('active')).toBe(false);
      expect(card().hasAttribute('inert')).toBe(true);
      await open();
      expect(card().hasAttribute('inert')).toBe(false);
      q<HTMLButtonElement>('.isc-continue').click();
      expect(card().hasAttribute('inert')).toBe(true);
    });

    it('shows the confirmation message directly above the buttons, outside the statistics groups', async () => {
      await open();
      const msg = q('.isc-message');
      expect(msg.textContent?.trim()).toBe(
        'Are you sure you want to submit your assessment? You cannot change your answers after submitting.'
      );
      expect(msg.closest('[role="group"]')).toBeNull();
      expect(
        msg
          .closest('#submit-dialog-content')
          ?.nextElementSibling?.classList.contains('isc-actions')
      ).toBe(true);
    });

    it('has two native buttons', async () => {
      const buttons = [
        ...el.querySelectorAll<HTMLButtonElement>('.isc-actions button')
      ];
      expect(
        buttons.map((b) => [b.tagName, b.type, b.textContent?.trim()])
      ).toEqual([
        ['BUTTON', 'button', 'Continue Assessment'],
        ['BUTTON', 'button', 'Submit Assessment']
      ]);
    });
  });

  describe('statistics', () => {
    it('reads each statistic as ONE group with one exposed text node; Time remaining uses justify mode', async () => {
      await open();
      const groups = [
        ...el.querySelectorAll<HTMLElement>('.submit-summary > [role="group"]')
      ];
      expect(
        groups.map((g) =>
          [...g.querySelectorAll('.intro-exposed-text')].map(
            (n) => n.textContent
          )
        )
      ).toEqual([
        ['Answered, 7'],
        ['Unanswered, 3'],
        ['Time remaining, 12 minutes and 30 seconds']
      ]);
      expect(
        groups.map((g) =>
          g
            .querySelector('.intro-exposed-text')
            ?.getAttribute('exposedtextmode')
        )
      ).toEqual(['cover', 'cover', 'justify']);
      for (const g of groups)
        expect(
          g.querySelector('[data-intro-visible]')?.getAttribute('aria-hidden')
        ).toBe('true');
      expect(q('.submit-summary').getAttribute('role')).toBe('none');
    });

    it('keeps the visible label and the MM:SS value, and takes a fresh snapshot each time', async () => {
      await open({ answered: 1, unanswered: 9, timeRemaining: '01:01' });
      expect(
        [...el.querySelectorAll('.submit-summary > div')].map((r) => [
          r.querySelector('dt')?.textContent?.trim(),
          r.querySelector('dd')?.textContent?.trim()
        ])
      ).toEqual([
        ['Answered', '1'],
        ['Unanswered', '9'],
        ['Time remaining', '01:01']
      ]);
      expect(el.querySelectorAll('.intro-exposed-text')[3].textContent).toBe(
        'Time remaining, 1 minute and 1 second'
      );
      q<HTMLButtonElement>('.isc-continue').click();
      await open({ answered: 4, unanswered: 6, timeRemaining: '00:30' });
      expect(el.querySelectorAll('.intro-exposed-text')[3].textContent).toBe(
        'Time remaining, 30 seconds'
      );
    });

    it('shows the marked-for-review note only when questions are marked, and never disables Submit', async () => {
      await open({ markedCount: 2 });
      expect(q('.submit-marked-notice').getAttribute('role')).toBe('note');
      expect(q('.submit-marked-notice').textContent).toContain('2');
      expect(q<HTMLButtonElement>('.isc-submit').disabled).toBe(false);
      q<HTMLButtonElement>('.isc-continue').click();
      await open({ markedCount: 0 });
      expect(el.querySelector('.submit-marked-notice')).toBeNull();
    });
  });

  describe('spoken time remaining', () => {
    it('uses plural, singular and mixed forms and leaves out a zero unit', async () => {
      expect(spokenTimeRemaining('14:10')).toBe('14 minutes and 10 seconds');
      expect(spokenTimeRemaining('01:01')).toBe('1 minute and 1 second');
      expect(spokenTimeRemaining('01:30')).toBe('1 minute and 30 seconds');
      expect(spokenTimeRemaining('02:01')).toBe('2 minutes and 1 second');
      expect(spokenTimeRemaining('05:00')).toBe('5 minutes');
      expect(spokenTimeRemaining('01:00')).toBe('1 minute');
      expect(spokenTimeRemaining('00:30')).toBe('30 seconds');
      expect(spokenTimeRemaining('00:01')).toBe('1 second');
      expect(spokenTimeRemaining('00:00')).toBe('0 seconds');
      expect(spokenTimeRemaining('1:05:09')).toBe(
        '1 hour, 5 minutes and 9 seconds'
      );
      expect(spokenTimeRemaining('soon')).toBe('soon');
    });
  });

  describe('opening and focus', () => {
    it('exposes the dialog, then focuses the exposed-text heading once in the next render hook', async () => {
      const spy = jest.spyOn(HTMLElement.prototype, 'focus');
      await open();
      expect(isOpen()).toBe(true);
      expect(card().hasAttribute('inert')).toBe(false);
      expect(q('.isc-backdrop').classList.contains('active')).toBe(true);
      expect(document.activeElement).toBe(q('h2'));
      expect(card().hasAttribute('aria-activedescendant')).toBe(false);
      expect(card().hasAttribute('tabindex')).toBe(false);
      expect(
        (spy.mock.instances as unknown as HTMLElement[]).filter(
          (i) => i === q('h2')
        ).length
      ).toBe(1);
      spy.mockRestore();
    });

    it('activates the sentinels while open and removes them when closed', async () => {
      await open();
      expect(q('.isc-sentinel').getAttribute('tabindex')).toBe('0');
      q<HTMLButtonElement>('.isc-continue').click();
      expect(q('.isc-sentinel').hasAttribute('tabindex')).toBe(false);
    });
  });

  describe('heading-first exposure (the heading is alone in the accessibility tree when it is focused)', () => {
    /** Everything after the heading: statistics, marked note, message, buttons. */
    const afterHeading = (): HTMLElement[] =>
      [
        '.submit-summary',
        '.submit-marked-notice',
        '.isc-message',
        '.isc-actions'
      ]
        .map((s) => el.querySelector<HTMLElement>(s))
        .filter((e): e is HTMLElement => e !== null);
    const settle = (): Promise<void> =>
      new Promise((r) => setTimeout(r, SUBMIT_DIALOG_SETTLE_MS + 60));

    it('is inert before it is opened (the closed dialog is settling too)', () => {
      expect(afterHeading().length).toBeGreaterThanOrEqual(3);
      for (const e of afterHeading()) expect(e.hasAttribute('inert')).toBe(true);
    });

    it('keeps everything after the heading inert at the moment the heading is focused, and never the heading itself', async () => {
      await open({ markedCount: 2 });
      expect(document.activeElement).toBe(q('h2'));
      expect(afterHeading().length).toBe(4);
      for (const e of afterHeading()) expect(e.hasAttribute('inert')).toBe(true);
      expect(q('h2').hasAttribute('inert')).toBe(false);
      expect(q('h2').closest('[inert]')).toBeNull();
      expect(el.querySelector('#submit-dialog-content')!.hasAttribute('inert')).toBe(false);
    });

    it('releases the statistics, message and buttons after the settle delay, with the heading still focused', async () => {
      await open({ markedCount: 2 });
      await settle();
      fixture.detectChanges();
      for (const e of afterHeading()) expect(e.hasAttribute('inert')).toBe(false);
      expect(document.activeElement).toBe(q('h2'));
      expect(isOpen()).toBe(true);
    });

    it('does not release after the dialog was closed early, and starts heading-only again on the next opening', async () => {
      await open();
      q<HTMLButtonElement>('.isc-continue').click();
      await settle();
      fixture.detectChanges();
      for (const e of afterHeading()) expect(e.hasAttribute('inert')).toBe(true);
      await open();
      for (const e of afterHeading()) expect(e.hasAttribute('inert')).toBe(true);
      await settle();
      fixture.detectChanges();
      for (const e of afterHeading()) expect(e.hasAttribute('inert')).toBe(false);
    });

    it('changes nothing visible: no class, style or layout attribute is added to the rows or the buttons', async () => {
      await open();
      const before = afterHeading().map((e) => e.className + '|' + e.getAttribute('style'));
      await settle();
      fixture.detectChanges();
      expect(afterHeading().map((e) => e.className + '|' + e.getAttribute('style'))).toEqual(before);
    });
  });

  describe('result and dismissal', () => {
    it('Continue Assessment resumes (false), exactly once, and restores focus to the opener', async () => {
      await open();
      q<HTMLButtonElement>('.isc-continue').click();
      q<HTMLButtonElement>('.isc-continue').click();
      expect(host.results).toEqual([false]);
      expect(isOpen()).toBe(false);
      expect(document.activeElement).toBe(q('#opener'));
    });

    it('Submit Assessment confirms (true), exactly once', async () => {
      await open();
      q<HTMLButtonElement>('.isc-submit').click();
      q<HTMLButtonElement>('.isc-submit').click();
      expect(host.results).toEqual([true]);
    });

    it('Escape (keyup) resumes (false) and restores focus', async () => {
      await open();
      document.dispatchEvent(
        new KeyboardEvent('keyup', { key: 'Escape', bubbles: true })
      );
      expect(host.results).toEqual([false]);
      expect(document.activeElement).toBe(q('#opener'));
    });

    it('ignores other keys', async () => {
      await open();
      document.dispatchEvent(
        new KeyboardEvent('keyup', { key: 'a', bubbles: true })
      );
      expect(host.results).toEqual([]);
      expect(isOpen()).toBe(true);
    });

    it('dismiss() closes it WITHOUT reporting a result and restores focus (timer expiry owns the submit)', async () => {
      await open();
      host.confirmation().dismiss();
      expect(isOpen()).toBe(false);
      expect(host.results).toEqual([]);
      expect(document.activeElement).toBe(q('#opener'));
      await open();
      q<HTMLButtonElement>('.isc-continue').click();
      expect(host.results).toEqual([false]);
    });

    it('dismiss() on a closed dialog is harmless', async () => {
      host.confirmation().dismiss();
      expect(host.results).toEqual([]);
    });
  });

  describe('background (hidden from assistive technology while open)', () => {
    it('hides the page behind the dialog with aria-hidden while open, never the dialog itself, and restores it on close', async () => {
      expect(
        el.querySelector('#opener')?.getAttribute('aria-hidden')
      ).toBeNull();
      await open();
      expect(q('#opener').getAttribute('aria-hidden')).toBe('true');
      expect(card().closest('[aria-hidden="true"]')).toBeNull();
      // Nothing stays inert once the heading-first exposure has settled (see the heading-first describe below).
      await new Promise((r) => setTimeout(r, SUBMIT_DIALOG_SETTLE_MS + 60));
      fixture.detectChanges();
      expect(el.querySelector('[inert]')).toBeNull();
      q<HTMLButtonElement>('.isc-continue').click();
      expect(q('#opener').hasAttribute('aria-hidden')).toBe(false);
    });

    it('restores a previous aria-hidden value and removes the rest, also when dismissed by the owner', async () => {
      q('#opener').setAttribute('aria-hidden', 'false');
      await open();
      expect(q('#opener').getAttribute('aria-hidden')).toBe('true');
      host.confirmation().dismiss();
      expect(q('#opener').getAttribute('aria-hidden')).toBe('false');
    });
  });

  describe('focus trap', () => {
    it('brings focus back inside when it lands on a sentinel or outside the dialog', async () => {
      await open();
      q('.isc-sentinel').focus();
      expect(card().contains(document.activeElement)).toBe(true);
      q<HTMLButtonElement>('#opener').focus();
      expect(card().contains(document.activeElement)).toBe(true);
    });

    it('stops trapping once closed', async () => {
      await open();
      q<HTMLButtonElement>('.isc-continue').click();
      q<HTMLButtonElement>('#opener').focus();
      expect(document.activeElement).toBe(q('#opener'));
    });
  });

  describe('lifecycle during and after the heading-first settle delay', () => {
    const wait = (ms: number): Promise<void> =>
      new Promise((r) => setTimeout(r, ms));
    const settle = (): Promise<void> => wait(SUBMIT_DIALOG_SETTLE_MS + 60);
    const escape = (): void => {
      document.dispatchEvent(
        new KeyboardEvent('keyup', { key: 'Escape', bubbles: true })
      );
    };
    const rest = (): HTMLElement[] =>
      ['.submit-summary', '.isc-message', '.isc-actions'].map((s) =>
        q<HTMLElement>(s)
      );
    const allInert = (): boolean =>
      rest().every((e) => e.hasAttribute('inert'));
    const noneInert = (): boolean =>
      rest().every((e) => !e.hasAttribute('inert'));

    it('repeated open / Continue / Escape cycles: each opening is heading-only first, released once, reported once, and focus returns to the opener every time', async () => {
      for (const how of ['continue', 'escape', 'continue', 'escape']) {
        host.results.length = 0;
        await open();
        expect(document.activeElement).toBe(q('h2'));
        expect(allInert()).toBe(true);
        await settle();
        fixture.detectChanges();
        expect(noneInert()).toBe(true);
        if (how === 'continue') q<HTMLButtonElement>('.isc-continue').click();
        else escape();
        expect(host.results).toEqual([false]);
        expect(document.activeElement).toBe(q('#opener'));
        expect(isOpen()).toBe(false);
        expect(card().hasAttribute('inert')).toBe(true);
      }
    });

    it('Escape during the delay closes it, reports false once, restores focus, and the cancelled timer never releases or refocuses anything', async () => {
      await open();
      escape();
      fixture.detectChanges();
      expect(host.results).toEqual([false]);
      expect(document.activeElement).toBe(q('#opener'));
      const spy = jest.spyOn(HTMLElement.prototype, 'focus');
      await settle();
      fixture.detectChanges();
      expect(allInert()).toBe(true); // still heading-only / closed: the timer was cancelled
      expect(card().hasAttribute('inert')).toBe(true);
      expect(host.results).toEqual([false]);
      expect(spy).not.toHaveBeenCalled();
      expect(document.activeElement).toBe(q('#opener'));
      spy.mockRestore();
    });

    it('timer expiry during the delay: dismiss() closes it WITHOUT reporting (the owner submits), restores focus, and nothing fires afterwards', async () => {
      await open();
      host.confirmation().dismiss();
      fixture.detectChanges();
      expect(host.results).toEqual([]);
      expect(isOpen()).toBe(false);
      expect(document.activeElement).toBe(q('#opener'));
      await settle();
      fixture.detectChanges();
      expect(host.results).toEqual([]);
      expect(allInert()).toBe(true);
      expect(card().hasAttribute('inert')).toBe(true);
      escape(); // the keyup listener is gone as well
      expect(host.results).toEqual([]);
    });

    it('dismissed before the focus hook even ran: the heading is never focused and no delay is started', async () => {
      const setTimeoutSpy = jest.spyOn(globalThis, 'setTimeout');
      q<HTMLButtonElement>('#opener').focus();
      host.confirmation().open(DATA);
      host.confirmation().dismiss(); // same task: afterNextRender has not run yet
      for (let i = 0; i < 3; i++) {
        fixture.detectChanges();
        await fixture.whenStable();
      }
      expect(document.activeElement).toBe(q('#opener'));
      expect(
        setTimeoutSpy.mock.calls.filter(
          ([, ms]) => ms === SUBMIT_DIALOG_SETTLE_MS
        ).length
      ).toBe(0);
      expect(host.confirmation().settling()).toBe(true);
      setTimeoutSpy.mockRestore();
    });

    it('destroyed during the delay: the timer is cancelled (never released), listeners are removed, and no result is reported', async () => {
      const instance = host.confirmation();
      const clearSpy = jest.spyOn(globalThis, 'clearTimeout');
      await open();
      fixture.destroy();
      expect(clearSpy).toHaveBeenCalled();
      await settle();
      expect(instance.settling()).toBe(true);
      escape();
      expect(host.results).toEqual([]);
      clearSpy.mockRestore();
    });

    it('closing and reopening inside the delay: the first opening\'s timer cannot release the second one early', async () => {
      await open();
      await wait(300);
      escape();
      await open();
      await wait(300); // ~600 ms after the FIRST opening, ~300 ms after the second
      fixture.detectChanges();
      expect(allInert()).toBe(true);
      await settle();
      fixture.detectChanges();
      expect(noneInert()).toBe(true);
      expect(host.results).toEqual([false]);
    });

    it('opening while already open is ignored: one focus call and one delay', async () => {
      const setTimeoutSpy = jest.spyOn(globalThis, 'setTimeout');
      const focusSpy = jest.spyOn(HTMLElement.prototype, 'focus');
      await open();
      host.confirmation().open({ ...DATA, answered: 99 });
      for (let i = 0; i < 3; i++) {
        fixture.detectChanges();
        await fixture.whenStable();
      }
      expect(
        (focusSpy.mock.instances as unknown as HTMLElement[]).filter(
          (i) => i === q('h2')
        ).length
      ).toBe(1);
      expect(
        setTimeoutSpy.mock.calls.filter(
          ([, ms]) => ms === SUBMIT_DIALOG_SETTLE_MS
        ).length
      ).toBe(1);
      expect(q('.submit-summary').textContent).toContain('7'); // the first snapshot, not 99
      setTimeoutSpy.mockRestore();
      focusSpy.mockRestore();
    });

    it('never submits twice: repeated Submit clicks, and Escape or Continue after Submit, report a single true', async () => {
      await open();
      await settle();
      fixture.detectChanges();
      q<HTMLButtonElement>('.isc-submit').click();
      q<HTMLButtonElement>('.isc-submit').click();
      escape();
      q<HTMLButtonElement>('.isc-continue').click();
      expect(host.results).toEqual([true]);
    });

    it('adds no announcement: no live region in the dialog, and releasing the delay touches no text node (no churn for a screen reader)', async () => {
      await open({ markedCount: 1 });
      expect(
        card().querySelector('[aria-live], [role="alert"], [role="status"]')
      ).toBeNull();
      const exposed = Array.from(
        card().querySelectorAll<HTMLElement>('.intro-exposed-text')
      );
      expect(exposed.length).toBe(4); // heading + three statistics
      const nodes = exposed.map((e) => e.firstChild);
      const headingHtml = q('h2').innerHTML;
      await settle();
      fixture.detectChanges();
      expect(exposed.map((e) => e.firstChild)).toEqual(nodes);
      exposed.forEach((e, i) => expect(e.firstChild).toBe(nodes[i]));
      expect(q('h2').innerHTML).toBe(headingHtml);
      expect(
        card().querySelector('[aria-live], [role="alert"], [role="status"]')
      ).toBeNull();
    });
  });
});
