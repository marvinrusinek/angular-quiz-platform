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

describe('QuizNavMenuComponent', () => {
  let fixture: ComponentFixture<QuizNavMenuComponent>;
  let router: Router;
  let themeService: ThemeService;

  const host = (): HTMLElement => fixture.nativeElement as HTMLElement;
  const trigger = (): HTMLButtonElement =>
    host().querySelector('.qd-menu__trigger') as HTMLButtonElement;
  const panel = (): HTMLElement | null =>
    host().querySelector('.qd-menu__panel');
  const entries = (): HTMLElement[] =>
    Array.from(host().querySelectorAll<HTMLElement>('.qd-menu__item'));
  /** The one phrase an entry speaks: the text of its exposed-text node (the visible content is aria-hidden). */
  const spokenText = (entry: Element): string =>
    (entry.querySelector('.intro-exposed-text')?.textContent ?? '').trim();
  const entryByLabel = (label: string): HTMLElement =>
    entries().find((entry) =>
      spokenText(entry).startsWith(label)
    ) as HTMLElement;
  const open = (): void => {
    trigger().click();
    fixture.detectChanges();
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
    fixture.detectChanges();
  });

  it('starts closed: a named disclosure button, aria-expanded false and no panel', () => {
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    expect(trigger().getAttribute('aria-controls')).toBe('qd-menu-panel');
    expect(trigger().textContent).toContain('Menu');
    expect(panel()).toBeNull();
  });

  it('opens a navigation landmark with the three sections', () => {
    open();
    expect(trigger().getAttribute('aria-expanded')).toBe('true');
    expect(panel()?.tagName).toBe('NAV');
    expect(panel()?.getAttribute('aria-label')).toBe('Main menu');
    const headings = Array.from(host().querySelectorAll('.qd-menu__heading'));
    expect(headings.map((heading) => spokenText(heading))).toEqual([
      'Topic Quizzes',
      'Interview Mode',
      'Preferences'
    ]);
  });

  it('has NO list semantics: no ul, ol, li or list roles (Narrator invents positions and stops on list items)', () => {
    open();
    expect(
      host().querySelector('ul, ol, li, [role=list], [role=listitem]')
    ).toBeNull();
    expect(host().querySelector('[role=none], [role=presentation]')).toBeNull();
  });

  it('is ONE flat container of only headings and entries: no section wrappers and no node between the last entry of a section and the next heading', () => {
    open();
    const children = Array.from((panel() as HTMLElement).children);
    expect(host().querySelector('.qd-menu__section')).toBeNull();
    expect(host().querySelector('.qd-menu__divider')).toBeNull();
    // 3 headings + 8 entries, in this order; the rule between sections is drawn by the next heading's ::before
    expect(
      children.map((child) =>
        child.classList.contains('qd-menu__heading')
          ? 'heading'
          : child.classList.contains('qd-menu__item')
            ? 'entry'
            : 'OTHER'
      )
    ).toEqual([
      'heading',
      'entry',
      'entry',
      'entry',
      'heading',
      'entry',
      'entry',
      'entry',
      'entry',
      'heading',
      'entry'
    ]);
  });

  // DIAGNOSTIC EXPERIMENT E1: the section headings are real <h2> elements (they were plain <p>), to test whether a semantic heading
  // before a link changes how Narrator Scan Mode treats the link. Same text, same styling, still not hidden, not focusable.
  it('keeps each section heading as a readable level-2 heading (not hidden, not focusable, no role or tabindex override)', () => {
    open();
    const headings = Array.from(host().querySelectorAll('.qd-menu__heading'));
    expect(headings.length).toBe(3);
    for (const heading of headings) {
      expect(heading.tagName).toBe('H2');
      expect(heading.hasAttribute('aria-hidden')).toBe(false);
      expect(heading.hasAttribute('role')).toBe(false);
      expect(heading.hasAttribute('tabindex')).toBe(false);
    }
  });

  // DIAGNOSTIC EXPERIMENT E2: each heading keeps its native <h2> semantics and gets the exposed-text group used by the Interview History
  // headings: the visible text is aria-hidden and ONE transparent text node with the same label is laid over the whole heading box.
  it('gives each heading the exposed-text group: an aria-hidden visible copy and exactly ONE exposed node, announced once', () => {
    open();
    const headings = Array.from(host().querySelectorAll('.qd-menu__heading'));
    expect(headings.length).toBe(3);
    for (const heading of headings) {
      expect(heading.tagName).toBe('H2');
      // exactly two children: the hidden visible copy and the one exposed node
      expect(heading.children.length).toBe(2);
      const visible = heading.children[0] as HTMLElement;
      expect(visible.getAttribute('aria-hidden')).toBe('true');
      expect(visible.hasAttribute('data-intro-visible')).toBe(true);
      expect(visible.hasAttribute('data-intro-font-ref')).toBe(true);
      const exposed = heading.children[1] as HTMLElement;
      expect(exposed.classList.contains('intro-exposed-text')).toBe(true);
      expect(exposed.hasAttribute('aria-hidden')).toBe(false);
      // the same words, once in each copy; the hidden copy is not announced
      expect((visible.textContent ?? '').trim()).toBe(spokenText(heading));
      expect(heading.querySelectorAll('.intro-exposed-text').length).toBe(1);
      // nothing focusable or interactive inside a heading
      expect(heading.querySelector('a, button, [tabindex]')).toBeNull();
    }
  });

  it('reads in the expected order: each heading directly before its own entries', () => {
    open();
    const sequence = Array.from(
      host().querySelectorAll('.qd-menu__heading, .qd-menu__item')
    ).map((element) =>
      element.classList.contains('qd-menu__heading')
        ? 'H:' + spokenText(element)
        : spokenText(element as HTMLElement)
    );
    expect(sequence).toEqual([
      'H:Topic Quizzes',
      'All Topic Quizzes',
      'Your Progress',
      'Achievements',
      'H:Interview Mode',
      'Build Your Interview',
      'Interview History',
      'Interview Readiness',
      'Topic Trends',
      'H:Preferences',
      'Appearance, ' + (themeService.isDark() ? 'Dark' : 'Light')
    ]);
  });

  it('installs no arrow-key handling: a screen reader owns the arrow keys', () => {
    open();
    const first = entries()[0];
    first.focus();
    for (const key of ['ArrowDown', 'ArrowUp', 'Home', 'End']) {
      const event = new KeyboardEvent('keydown', {
        key,
        bubbles: true,
        cancelable: true
      });
      panel()?.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
    }
    expect(document.activeElement).toBe(first);
  });

  it('lists exactly the approved entries that have a real destination, in order', () => {
    open();
    const labels = entries().map((e) => spokenText(e));
    expect(labels).toEqual([
      'All Topic Quizzes',
      'Your Progress',
      'Achievements',
      'Build Your Interview',
      'Interview History',
      'Interview Readiness',
      'Topic Trends',
      'Appearance, ' + (themeService.isDark() ? 'Dark' : 'Light')
    ]);
  });

  it('points every link at an existing route', () => {
    open();
    const hrefs = Array.from(host().querySelectorAll('a.qd-menu__item')).map(
      (a) => a.getAttribute('href')
    );
    expect(hrefs).toEqual([
      '/progress',
      '/achievements',
      '/interview',
      '/interview/history',
      '/interview/readiness',
      '/interview/trends'
    ]);
    for (const href of hrefs) expect(ROUTES).toContain(href as string);
  });

  it('makes every entry ONE accessibility stop with the exposed-text pattern: a native control holding an aria-hidden visual and exactly ONE exposed text node, no aria-label', () => {
    open();
    const controls = entries();
    expect(controls.length).toBe(8);
    for (const control of controls) {
      // exactly two children: the aria-hidden visual (icon + label [+ value]) and the one exposed-text node
      expect(control.children.length).toBe(2);
      const visual = control.children[0] as HTMLElement;
      expect(visual.classList.contains('qd-menu__visual')).toBe(true);
      expect(visual.getAttribute('aria-hidden')).toBe('true');
      expect(visual.hasAttribute('data-intro-visible')).toBe(true);
      const exposed = control.children[1] as HTMLElement;
      expect(exposed.classList.contains('intro-exposed-text')).toBe(true);
      expect(exposed.hasAttribute('aria-hidden')).toBe(false);
      // the control is named by that one text node, not by an aria-label (that would announce the phrase twice)
      expect(control.hasAttribute('aria-label')).toBe(false);
      expect(control.hasAttribute('aria-labelledby')).toBe(false);
      // the phrase is the visible label (plus the value for Appearance)
      const visibleLabel = visual
        .querySelector('.qd-menu__label')
        ?.textContent?.trim() as string;
      expect(spokenText(control).startsWith(visibleLabel)).toBe(true);
      // the icon is not part of the spoken text; nothing focusable is nested
      expect(spokenText(control)).not.toMatch(
        /dashboard|assessment|emoji_events|palette|trending_up/
      );
      expect(control.querySelector('a, button, [tabindex]')).toBeNull();
      expect(control.querySelectorAll('.intro-exposed-text').length).toBe(1);
    }
    expect(host().querySelector('[title]')).toBeNull();
  });

  it('keeps native semantics: links are anchors with an href, actions are type=button buttons', () => {
    open();
    expect(host().querySelectorAll('a.qd-menu__item[href]').length).toBe(6);
    const buttons = Array.from(host().querySelectorAll('button.qd-menu__item'));
    expect(buttons.length).toBe(2);
    for (const button of buttons)
      expect(button.getAttribute('type')).toBe('button');
  });

  it('marks the page the user is on with aria-current', async () => {
    open();
    expect(entryByLabel('All Topic Quizzes').getAttribute('aria-current')).toBe(
      'page'
    );
    expect(
      entryByLabel('Your Progress').getAttribute('aria-current')
    ).toBeNull();

    await router.navigateByUrl('/interview/history');
    fixture.detectChanges();
    open();
    expect(entryByLabel('Interview History').getAttribute('aria-current')).toBe(
      'page'
    );
    // exact match: the Builder at /interview is not current on /interview/history
    expect(
      entryByLabel('Build Your Interview').getAttribute('aria-current')
    ).toBeNull();
    expect(
      entryByLabel('All Topic Quizzes').getAttribute('aria-current')
    ).toBeNull();
  });

  it('Escape closes the panel and returns focus to the button', () => {
    open();
    entries()[1].focus();
    host().dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })
    );
    fixture.detectChanges();
    expect(panel()).toBeNull();
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(trigger());
  });

  it('Escape does nothing while closed', () => {
    host().dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })
    );
    expect(panel()).toBeNull();
  });

  it('closes after navigation, and when the page it links to is already shown', async () => {
    open();
    await router.navigateByUrl('/progress');
    fixture.detectChanges();
    expect(panel()).toBeNull();

    open();
    entryByLabel('Your Progress').click();
    fixture.detectChanges();
    expect(panel()).toBeNull();
  });

  it('closes on a click outside, stays open on a click inside', () => {
    open();
    host()
      .querySelector('.qd-menu__panel')
      ?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    fixture.detectChanges();
    expect(panel()).not.toBeNull();
    document.body.click();
    fixture.detectChanges();
    expect(panel()).toBeNull();
  });

  it('"All Topic Quizzes" emits browseAll and closes the panel', () => {
    const emitted = jest.fn();
    fixture.componentInstance.browseAll.subscribe(emitted);
    open();
    entryByLabel('All Topic Quizzes').click();
    fixture.detectChanges();
    expect(emitted).toHaveBeenCalledTimes(1);
    expect(panel()).toBeNull();
  });

  it('"Appearance" switches the theme, shows it, and keeps the panel open', () => {
    open();
    const before = themeService.isDark();
    expect(spokenText(entryByLabel('Appearance'))).toBe(
      'Appearance, ' + (before ? 'Dark' : 'Light')
    );
    entryByLabel('Appearance').click();
    fixture.detectChanges();
    expect(themeService.isDark()).toBe(!before);
    expect(spokenText(entryByLabel('Appearance'))).toBe(
      'Appearance, ' + (before ? 'Light' : 'Dark')
    );
    expect(panel()).not.toBeNull();
  });
});
