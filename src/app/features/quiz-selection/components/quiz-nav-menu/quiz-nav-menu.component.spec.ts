import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';

import { ThemeService } from '@shared/services/ui/theme.service';
import { QuizNavMenuComponent } from './quiz-nav-menu.component';

@Component({ standalone: true, template: '' })
class StubPageComponent {}

const ROUTES = [
  '/quiz',
  '/progress',
  '/achievements',
  '/interview',
  '/interview/history',
  '/interview/readiness',
  '/interview/trends'
];

/**
 * The Quiz Selection navigation as a DISCLOSURE: a button with aria-expanded/aria-controls that shows a panel of
 * native <button> entries (links navigate through the router) under real <h2> section headings. There are no menu or menuitem roles (Chrome gives every menuitem an unsuppressible "item X of N" position).
 */
describe('QuizNavMenuComponent (disclosure, all-button entries)', () => {
  let fixture: ComponentFixture<QuizNavMenuComponent>;
  let router: Router;
  let themeService: ThemeService;

  const host = (): HTMLElement => fixture.nativeElement as HTMLElement;
  const trigger = (): HTMLButtonElement =>
    host().querySelector('.qd-menu__trigger') as HTMLButtonElement;
  const panel = (): HTMLElement =>
    host().querySelector('#qd-menu-panel') as HTMLElement;
  const entries = (): HTMLElement[] =>
    Array.from(host().querySelectorAll<HTMLElement>('.qd-menu__item'));
  const labelOf = (item: Element): string =>
    (item.querySelector('.qd-menu__label')?.textContent ?? '').trim();
  const entryByLabel = (label: string): HTMLElement =>
    entries().find((item) => labelOf(item) === label) as HTMLElement;
  const settle = async (): Promise<void> => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  };
  const press = (element: Element, key: string): void => {
    element.dispatchEvent(
      new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
    );
  };
  const open = async (): Promise<void> => {
    trigger().click();
    await settle();
  };

  beforeEach(async () => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [QuizNavMenuComponent],
      providers: [
        provideRouter(
          ROUTES.map((path) => ({
            path: path.slice(1),
            component: StubPageComponent
          }))
        )
      ]
    });
    router = TestBed.inject(Router);
    themeService = TestBed.inject(ThemeService);
    await router.navigateByUrl('/quiz');
    fixture = TestBed.createComponent(QuizNavMenuComponent);
    document.body.appendChild(host());
    await settle();
  });

  afterEach(() => host().remove());

  describe('disclosure semantics', () => {
    it('has a named button with aria-expanded and aria-controls, and no menu popup semantics', () => {
      expect(trigger().textContent).toContain('Menu');
      expect(trigger().getAttribute('aria-expanded')).toBe('false');
      expect(trigger().getAttribute('aria-controls')).toBe(panel().id);
      expect(trigger().hasAttribute('aria-haspopup')).toBe(false);
    });

    it('has NO menu or menuitem roles anywhere (that role is what makes Chrome announce "item X of 8")', () => {
      expect(
        host().querySelectorAll('[role=menu],[role=menuitem],[role=menubar]')
      ).toHaveLength(0);
    });

    it('the panel is a navigation named "Main menu", hidden while closed and shown when open', async () => {
      expect(panel().tagName).toBe('NAV');
      expect(panel().getAttribute('aria-label')).toBe('Main menu');
      expect(panel().hidden).toBe(true);
      await open();
      expect(panel().hidden).toBe(false);
      expect(trigger().getAttribute('aria-expanded')).toBe('true');
    });

    it('three groups, each named by its own heading (aria-labelledby), with no second name', () => {
      const groups = Array.from(panel().querySelectorAll('[role=group]'));
      expect(groups).toHaveLength(3);
      expect(
        groups.map((group) =>
          document
            .getElementById(group.getAttribute('aria-labelledby') ?? '')
            ?.textContent?.trim()
        )
      ).toEqual(['Topic Quizzes', 'Interview Mode', 'Preferences']);
      for (const group of groups) {
        expect(group.hasAttribute('aria-label')).toBe(false);
        const heading = document.getElementById(
          group.getAttribute('aria-labelledby') ?? ''
        ) as HTMLElement;
        expect(group.contains(heading)).toBe(true);
        expect(heading.hasAttribute('aria-hidden')).toBe(false);
        expect(heading.hasAttribute('tabindex')).toBe(false);
      }
    });

    it('section titles are real <h2> headings: exposed, not focusable, each its own reading stop', () => {
      const headings = Array.from(
        panel().querySelectorAll('h2.qd-menu__heading')
      );
      expect(headings.map((h) => h.textContent!.trim())).toEqual([
        'Topic Quizzes',
        'Interview Mode',
        'Preferences'
      ]);
      for (const h of headings) {
        expect(h.hasAttribute('tabindex')).toBe(false);
        expect(h.hasAttribute('aria-hidden')).toBe(false);
      }
      // no second, duplicate announcement of the section on the first entry
      expect(panel().querySelectorAll('[aria-describedby]')).toHaveLength(0);
    });

    it('lists exactly the eight entries in order, as exposed text: no aria-label, aria-hidden icon', () => {
      expect(entries().map(labelOf)).toEqual([
        'All Topic Quizzes',
        'Your Progress',
        'Achievements',
        'Build Your Interview',
        'Interview History',
        'Interview Readiness',
        'Topic Trends',
        'Dark Mode'
      ]);
      for (const item of entries()) {
        expect(item.hasAttribute('aria-label')).toBe(false);
        expect(item.hasAttribute('role')).toBe(false);
        expect(
          item.querySelector('.qd-menu__icon')?.getAttribute('aria-hidden')
        ).toBe('true');
      }
    });

    it('all eight entries are native buttons: no anchors, no roles (so no "item X of 8" position)', () => {
      expect(panel().querySelectorAll('a')).toHaveLength(0);
      const buttons = Array.from(
        panel().querySelectorAll('button.qd-menu__item')
      );
      expect(buttons).toHaveLength(8);
      for (const button of buttons) {
        expect(button.getAttribute('type')).toBe('button');
        expect(button.hasAttribute('role')).toBe(false);
      }
    });

    it('marks the page the user is on with aria-current (exact match)', async () => {
      expect(
        entryByLabel('All Topic Quizzes').getAttribute('aria-current')
      ).toBe('page');
      expect(
        entryByLabel('Your Progress').getAttribute('aria-current')
      ).toBeNull();
      await router.navigateByUrl('/interview/history');
      await settle();
      expect(
        entryByLabel('Interview History').getAttribute('aria-current')
      ).toBe('page');
      expect(
        entryByLabel('Build Your Interview').getAttribute('aria-current')
      ).toBeNull();
    });
  });

  describe('opening, closing and focus', () => {
    it('opens on click (Enter and Space activate a native button as a click); focus stays on the button', async () => {
      trigger().focus();
      await open();
      expect(trigger().getAttribute('aria-expanded')).toBe('true');
      expect(document.activeElement).toBe(trigger());
      trigger().click(); // a second activation closes it
      await settle();
      expect(trigger().getAttribute('aria-expanded')).toBe('false');
    });

    it('Escape closes the panel and returns focus to the button', async () => {
      await open();
      entries()[2].focus();
      press(entries()[2], 'Escape');
      await settle();
      expect(trigger().getAttribute('aria-expanded')).toBe('false');
      expect(panel().hidden).toBe(true);
      expect(document.activeElement).toBe(trigger());
    });

    it('an outside click closes it; a click inside the component does not', async () => {
      await open();
      host()
        .querySelector('.qd-menu__heading')!
        .dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await settle();
      expect(trigger().getAttribute('aria-expanded')).toBe('true');

      document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await settle();
      expect(trigger().getAttribute('aria-expanded')).toBe('false');
    });

    it('closes when focus leaves the component, but not when it moves between its own entries', async () => {
      await open();
      const outside = document.createElement('button');
      document.body.appendChild(outside);
      entries()[0].dispatchEvent(
        new FocusEvent('focusout', {
          bubbles: true,
          relatedTarget: entries()[1]
        })
      );
      await settle();
      expect(trigger().getAttribute('aria-expanded')).toBe('true');

      entries()[7].dispatchEvent(
        new FocusEvent('focusout', { bubbles: true, relatedTarget: outside })
      );
      await settle();
      expect(trigger().getAttribute('aria-expanded')).toBe('false');
      outside.remove();
    });

    it('selecting a link entry navigates through the router to its route and closes the panel', async () => {
      const navigate = jest.spyOn(router, 'navigateByUrl');
      await open();
      entryByLabel('Achievements').click();
      await settle();
      expect(navigate).toHaveBeenCalledWith('/achievements');
      expect(trigger().getAttribute('aria-expanded')).toBe('false');
    });

    it('"All Topic Quizzes" emits browseAll exactly once, closes, and returns focus to the button', async () => {
      const emitted = jest.fn();
      fixture.componentInstance.browseAll.subscribe(emitted);
      await open();
      entryByLabel('All Topic Quizzes').click();
      await settle();
      expect(emitted).toHaveBeenCalledTimes(1);
      expect(trigger().getAttribute('aria-expanded')).toBe('false');
      expect(document.activeElement).toBe(trigger());
    });

    it('has no roving or arrow-key handling of its own: Tab order is the native order of the entries', async () => {
      await open();
      const focusable = Array.from(
        panel().querySelectorAll<HTMLElement>('button')
      );
      expect(focusable).toEqual(entries());
      for (const el of focusable)
        expect(el.getAttribute('tabindex')).toBeNull();
    });
  });

  describe('the theme entry names the mode it switches to', () => {
    const themeItem = (): HTMLElement => entries()[entries().length - 1];
    const iconOf = (): HTMLElement =>
      themeItem().querySelector('.qd-menu__icon mat-icon') as HTMLElement;

    it('light theme: moon icon + "Dark Mode"; no value pill, no aria-label override', () => {
      expect(themeService.isDark()).toBe(false);
      expect(labelOf(themeItem())).toBe('Dark Mode');
      expect(iconOf().getAttribute('data-mat-icon-name')).toBe(
        'theme-dark-mode'
      );
      expect(host().querySelector('.qd-menu__value')).toBeNull();
      expect(themeItem().hasAttribute('aria-label')).toBe(false);
      expect(themeItem().textContent!.replace(/\s+/g, ' ').trim()).toBe(
        'Dark Mode'
      );
    });

    it('dark theme: sun icon + "Light Mode"', async () => {
      themeService.theme.set('dark');
      await settle();
      expect(labelOf(themeItem())).toBe('Light Mode');
      expect(iconOf().getAttribute('data-mat-icon-name')).toBe(
        'theme-light-mode'
      );
    });

    it('selecting it switches the theme exactly once; label and icon update immediately; the choice is saved', async () => {
      const toggle = jest.spyOn(themeService, 'toggle');
      await open();
      themeItem().click();
      await settle();

      expect(toggle).toHaveBeenCalledTimes(1);
      expect(themeService.isDark()).toBe(true);
      expect(labelOf(themeItem())).toBe('Light Mode');
      expect(iconOf().getAttribute('data-mat-icon-name')).toBe(
        'theme-light-mode'
      );
      expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
      expect(localStorage.getItem('quiz-app-theme')).toBe('dark');
      expect(trigger().getAttribute('aria-expanded')).toBe('false');
      expect(document.activeElement).toBe(trigger());
    });

    it('stays in sync when the theme is changed elsewhere (the header toggle uses the same ThemeService)', async () => {
      themeService.toggle();
      await settle();
      expect(labelOf(themeItem())).toBe('Light Mode');
      themeService.toggle();
      await settle();
      expect(labelOf(themeItem())).toBe('Dark Mode');
    });
  });
});
