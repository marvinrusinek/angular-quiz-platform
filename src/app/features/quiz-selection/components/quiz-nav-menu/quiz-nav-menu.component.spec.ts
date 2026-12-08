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
 * The Quiz Selection menu on the Angular Aria menu (prototype): ngMenuTrigger, ngMenu (role="menu"), ngMenuItem (role="menuitem")
 * and named groups. The component has no key or focus code of its own; these tests pin the structure and the library behavior the
 * menu relies on.
 */
describe('QuizNavMenuComponent (Angular Aria menu)', () => {
  let fixture: ComponentFixture<QuizNavMenuComponent>;
  let router: Router;
  let themeService: ThemeService;

  const host = (): HTMLElement => fixture.nativeElement as HTMLElement;
  const trigger = (): HTMLButtonElement =>
    host().querySelector('.qd-menu__trigger') as HTMLButtonElement;
  const menu = (): HTMLElement =>
    host().querySelector('[role=menu]') as HTMLElement;
  const items = (): HTMLElement[] =>
    Array.from(host().querySelectorAll<HTMLElement>('[role=menuitem]'));
  const labelOf = (item: Element): string =>
    (item.querySelector('.qd-menu__label')?.textContent ?? '').trim();
  const itemByLabel = (label: string): HTMLElement =>
    items().find((item) => labelOf(item) === label) as HTMLElement;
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

  it('has a named menu button wired by the library: aria-haspopup, aria-expanded and aria-controls', () => {
    expect(trigger().textContent).toContain('Menu');
    expect(trigger().getAttribute('aria-haspopup')).toBe('true');
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    expect(trigger().getAttribute('aria-controls')).toBe(menu().id);
  });

  // VARIANT V1 (Narrator test): each group is named by its own heading through aria-labelledby, and the heading text is exposed (it was
  // aria-hidden, with an aria-label on the group).
  it('has a role=menu named "Main menu" holding three groups, each named by its own heading (aria-labelledby)', () => {
    expect(menu().getAttribute('aria-label')).toBe('Main menu');
    const groups = Array.from(menu().querySelectorAll('[role=group]'));
    expect(groups.length).toBe(3);
    expect(
      groups.map((group) => {
        const heading = document.getElementById(
          group.getAttribute('aria-labelledby') ?? ''
        );
        return heading?.textContent?.trim();
      })
    ).toEqual(['Topic Quizzes', 'Interview Mode', 'Preferences']);
    for (const group of groups) {
      // named once, by the heading: no second name on the group itself
      expect(group.hasAttribute('aria-label')).toBe(false);
      const heading = document.getElementById(
        group.getAttribute('aria-labelledby') ?? ''
      ) as HTMLElement;
      // the heading lives inside its own group, is exposed, and is neither focusable nor a menu item
      expect(group.contains(heading)).toBe(true);
      expect(heading.hasAttribute('aria-hidden')).toBe(false);
      expect(heading.hasAttribute('tabindex')).toBe(false);
      expect(heading.hasAttribute('role')).toBe(false);
      expect(heading.hasAttribute('ngMenuItem')).toBe(false);
    }
  });

  // VARIANT V2 (Narrator test): the section is announced without a new stop: the FIRST entry of each group is described by its heading
  // (aria-describedby). The headings are not focusable and the other entries carry no description, so nothing repeats.
  it('describes the first entry of each section by its heading, and no other entry', () => {
    const groups = Array.from(menu().querySelectorAll('[role=group]'));
    expect(groups.length).toBe(3);
    for (const group of groups) {
      const groupHeadingId = group.getAttribute('aria-labelledby');
      const entries = Array.from(
        group.querySelectorAll<HTMLElement>('[role=menuitem]')
      );
      entries.forEach((entry, index) => {
        if (index === 0) {
          expect(entry.getAttribute('aria-describedby')).toBe(groupHeadingId);
        } else {
          expect(entry.hasAttribute('aria-describedby')).toBe(false);
        }
      });
    }
  });

  it('lists exactly the approved entries, in order, each ONE menu item', () => {
    expect(items().map(labelOf)).toEqual([
      'All Topic Quizzes',
      'Your Progress',
      'Achievements',
      'Build Your Interview',
      'Interview History',
      'Interview Readiness',
      'Topic Trends',
      'Appearance'
    ]);
    for (const item of items()) {
      // the name is the visible text; no aria-label to repeat it, and the icon is hidden
      expect(item.hasAttribute('aria-label')).toBe(false);
      expect(
        item.querySelector('.qd-menu__icon')?.getAttribute('aria-hidden')
      ).toBe('true');
    }
  });

  it('keeps native anchors for every link and real buttons for the two actions', () => {
    const anchors = Array.from(menu().querySelectorAll('a[role=menuitem]'));
    expect(anchors.map((a) => a.getAttribute('href'))).toEqual([
      '/progress',
      '/achievements',
      '/interview',
      '/interview/history',
      '/interview/readiness',
      '/interview/trends'
    ]);
    for (const href of anchors.map((a) => a.getAttribute('href'))) {
      expect(ROUTES).toContain(href as string);
    }
    const buttons = Array.from(
      menu().querySelectorAll('button[role=menuitem]')
    );
    expect(buttons.map(labelOf)).toEqual(['All Topic Quizzes', 'Appearance']);
    for (const button of buttons)
      expect(button.getAttribute('type')).toBe('button');
  });

  it('opens with the library: aria-expanded true, and focus moves to the FIRST entry', async () => {
    await open();
    expect(trigger().getAttribute('aria-expanded')).toBe('true');
    expect(menu().getAttribute('data-visible')).toBe('true');
    expect(document.activeElement).toBe(itemByLabel('All Topic Quizzes'));
  });

  it('moves focus between entries with the arrow keys, Home and End (the library handles them)', async () => {
    await open();
    press(document.activeElement as Element, 'ArrowDown');
    await settle();
    expect(document.activeElement).toBe(itemByLabel('Your Progress'));
    press(document.activeElement as Element, 'End');
    await settle();
    expect(document.activeElement).toBe(itemByLabel('Appearance'));
    press(document.activeElement as Element, 'Home');
    await settle();
    expect(document.activeElement).toBe(itemByLabel('All Topic Quizzes'));
  });

  it('Escape closes the menu and restores focus to the button', async () => {
    await open();
    press(document.activeElement as Element, 'Escape');
    await settle();
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    expect(menu().getAttribute('data-visible')).toBe('false');
    expect(document.activeElement).toBe(trigger());
  });

  it('marks the page the user is on with aria-current (exact match)', async () => {
    expect(itemByLabel('All Topic Quizzes').getAttribute('aria-current')).toBe(
      'page'
    );
    expect(
      itemByLabel('Your Progress').getAttribute('aria-current')
    ).toBeNull();
    await router.navigateByUrl('/interview/history');
    await settle();
    expect(itemByLabel('Interview History').getAttribute('aria-current')).toBe(
      'page'
    );
    expect(
      itemByLabel('Build Your Interview').getAttribute('aria-current')
    ).toBeNull();
  });

  it('selecting a LINK entry navigates through the router (Enter and Space are consumed by the library, so selection does it)', async () => {
    const navigate = jest.spyOn(router, 'navigateByUrl');
    await open();
    itemByLabel('Achievements').click();
    await settle();
    expect(navigate).toHaveBeenCalledWith('/achievements');
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
  });

  it('"All Topic Quizzes" emits browseAll exactly once and closes the menu', async () => {
    const emitted = jest.fn();
    fixture.componentInstance.browseAll.subscribe(emitted);
    await open();
    itemByLabel('All Topic Quizzes').click();
    await settle();
    expect(emitted).toHaveBeenCalledTimes(1);
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
  });

  it('"Appearance" switches the theme exactly once and shows its value', async () => {
    const before = themeService.isDark();
    expect(itemByLabel('Appearance').textContent).toContain(
      before ? 'Dark' : 'Light'
    );
    await open();
    itemByLabel('Appearance').click();
    await settle();
    expect(themeService.isDark()).toBe(!before);
  });

  it('has no component-level key handling: the host registers no keydown listener', () => {
    const keydownSpy = jest.spyOn(host(), 'addEventListener');
    expect(keydownSpy).not.toHaveBeenCalled();
    expect(host().getAttribute('tabindex')).toBeNull();
  });
});
