import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  output,
  signal,
  viewChild
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { MatIconModule, MatIconRegistry } from '@angular/material/icon';
import { DomSanitizer } from '@angular/platform-browser';
import { filter, map } from 'rxjs';

import { registerThemeIcons } from '../../../../components/theme-toggle/theme-icons';
import { ThemeService } from '@shared/services/ui/theme.service';

/** A menu entry that navigates to a route of the app. */
interface MenuLink {
  readonly id: string;
  readonly kind: 'link';
  readonly label: string;
  readonly icon: string;
  readonly route: string;
}

/** A menu entry that acts on the current page instead of navigating. */
interface MenuAction {
  readonly id: 'browse-all' | 'appearance';
  readonly kind: 'action';
  readonly label: string;
  readonly icon: string;
}

type MenuItem = MenuLink | MenuAction;

interface MenuSection {
  readonly id: string;
  readonly label: string;
  readonly items: readonly MenuItem[];
}

/** The page the Quiz Selection list lives on. */
const QUIZ_LIST_ROUTE = '/quiz';

/**
 * The Quiz Selection navigation, as a DISCLOSURE: a button (aria-expanded, aria-controls) that shows and hides a panel of native <button>
 * entries grouped in named sections under real <h2> headings. There are deliberately no menu or menuitem roles: Chrome gives every
 * menuitem a position ("item 3 of 8") that cannot be turned off. Every entry is a button because, in Narrator Scan Mode, a native link
 * reached right after another link gets text selection instead of real focus (no full rectangle, no focus ring), while buttons always get both.
 * Link entries navigate through the router. See docs/accessibility/hamburger-menu-navigation.md for the decision and the evidence.
 *
 * Keyboard and focus: Tab and Shift+Tab move through the entries (native), Enter or Space activates the focused button, Escape closes the
 * panel and returns focus to the menu button, and the panel also closes on an outside click or when focus leaves the component.
 *
 * Every link entry points at a route that exists. "All Topic Quizzes" and the theme entry act on the current page.
 */
@Component({
  selector: 'aqp-quiz-nav-menu',
  standalone: true,
  imports: [MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:click)': 'onDocumentClick($event)',
    '(keydown.escape)': 'onEscape()',
    '(focusout)': 'onFocusOut($event)'
  },
  templateUrl: './quiz-nav-menu.component.html',
  styleUrl: './quiz-nav-menu.component.scss'
})
export class QuizNavMenuComponent {
  private readonly router = inject(Router);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly trigger =
    viewChild<ElementRef<HTMLButtonElement>>('trigger');
  readonly themeService = inject(ThemeService);

  constructor() {
    // The theme entry shows the bundled moon/sun SVG (the font has no dark_mode/light_mode glyphs); idempotent, shared with the header toggle.
    registerThemeIcons(inject(MatIconRegistry), inject(DomSanitizer));
  }

  /** "All Topic Quizzes" was chosen: the page scrolls to its quiz list. */
  readonly browseAll = output<void>();

  /** Whether the panel is shown (the trigger's aria-expanded). */
  readonly isOpen = signal(false);

  readonly sections: readonly MenuSection[] = [
    {
      id: 'topic-quizzes',
      label: $localize`Topic Quizzes`,
      items: [
        {
          id: 'browse-all',
          kind: 'action',
          label: $localize`All Topic Quizzes`,
          icon: 'dashboard'
        },
        {
          id: 'progress',
          kind: 'link',
          label: $localize`Your Progress`,
          icon: 'assessment',
          route: '/progress'
        },
        {
          id: 'achievements',
          kind: 'link',
          label: $localize`Achievements`,
          icon: 'emoji_events',
          route: '/achievements'
        }
      ]
    },
    {
      id: 'interview-mode',
      label: $localize`Interview Mode`,
      items: [
        {
          id: 'interview-builder',
          kind: 'link',
          label: $localize`Build Your Interview`,
          icon: 'build',
          route: '/interview'
        },
        {
          id: 'interview-history',
          kind: 'link',
          label: $localize`Interview History`,
          icon: 'history',
          route: '/interview/history'
        },
        {
          id: 'interview-readiness',
          kind: 'link',
          label: $localize`Interview Readiness`,
          icon: 'speed',
          route: '/interview/readiness'
        },
        {
          id: 'interview-trends',
          kind: 'link',
          label: $localize`Topic Trends`,
          icon: 'trending_up',
          route: '/interview/trends'
        }
      ]
    },
    {
      id: 'preferences',
      label: $localize`Preferences`,
      items: [
        {
          id: 'appearance',
          kind: 'action',
          // Placeholder: the entry's label and icon are derived from the theme (appearanceActionLabel, themeService.icon()).
          label: $localize`Switch theme`,
          icon: ''
        }
      ]
    }
  ];

  /** The current path, without query or fragment, kept up to date on every navigation. */
  private readonly currentPath = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(() => this.pathOf(this.router.url))
    ),
    { initialValue: this.pathOf(this.router.url) }
  );

  /** The theme entry's label names the mode it SWITCHES TO: moon + "Dark Mode" in the light theme, sun + "Light Mode" in the dark theme. */
  readonly appearanceActionLabel = computed(() =>
    this.themeService.isDark() ? $localize`Light Mode` : $localize`Dark Mode`
  );

  /** Is `route` the page the user is on? Exact match: /interview is not current on /interview/history. */
  isCurrentPage(item: MenuItem): boolean {
    if (item.kind === 'link') return this.currentPath() === item.route;
    return item.id === 'browse-all' && this.currentPath() === QUIZ_LIST_ROUTE;
  }

  toggle(): void {
    this.isOpen.update((open) => !open);
  }

  /** Close the panel; `restoreFocus` returns focus to the button (Escape and the two buttons; a link moves on to its page). */
  close(restoreFocus = false): void {
    if (!this.isOpen()) return;
    this.isOpen.set(false);
    if (restoreFocus) this.trigger()?.nativeElement.focus();
  }

  /** Every entry is a button: a link entry navigates through the router, the two actions act on the page. Native click covers mouse, Enter and Space. */
  activate(item: MenuItem): void {
    if (item.kind === 'link') {
      void this.router.navigateByUrl(item.route);
      this.close(true);
      return;
    }
    if (item.id === 'browse-all') {
      this.browseAll.emit();
    } else {
      this.themeService.toggle();
    }
    this.close(true);
  }

  onEscape(): void {
    this.close(true);
  }

  /** A click outside the component dismisses the panel (focus stays where the click put it). */
  onDocumentClick(event: Event): void {
    if (!this.host.nativeElement.contains(event.target as Node)) this.close();
  }

  /** Focus left the component (Tab past the last entry, Shift+Tab before the button): close, without moving focus. */
  onFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget as Node | null;
    if (next && !this.host.nativeElement.contains(next)) this.close();
  }

  private pathOf(url: string): string {
    return url.split(/[?#]/)[0] ?? '';
  }
}
