import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  output,
  signal,
  viewChild
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { filter, map } from 'rxjs';

import { IntroExposedTextDirective } from '../../../../directives/intro-exposed-text.directive';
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
 * The Quiz Selection menu: a disclosure button (the hamburger) that opens a
 * grouped navigation panel.
 *
 * Every entry points at a route that exists (see the app's route files);
 * entries for pages that do not exist are deliberately absent. "All Topic
 * Quizzes" and "Appearance" act on the current page, so they are buttons.
 *
 * ACCESSIBILITY. A disclosure (button + aria-expanded + a <nav> of lists), not
 * an ARIA menu: these are navigation links. Each section is a list named by its
 * heading (the visible heading text is hidden from assistive technology so it
 * is announced once, as the list's name). Icons are decorative, so each item
 * is announced once, by its label. The current page gets aria-current. Escape
 * closes the panel and returns focus to the button; Tab moves between entries;
 * choosing an item, navigating, or clicking outside closes it. There is no
 * custom arrow-key handling: a screen reader owns the arrow keys.
 */
@Component({
  selector: 'aqp-quiz-nav-menu',
  standalone: true,
  imports: [MatIconModule, RouterLink, IntroExposedTextDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './quiz-nav-menu.component.html',
  styleUrl: './quiz-nav-menu.component.scss',
  host: {
    '(keydown.escape)': 'closeAndRestoreFocus()',
    '(document:click)': 'closeWhenClickedOutside($event)'
  }
})
export class QuizNavMenuComponent {
  private readonly router = inject(Router);
  private readonly hostElement = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly triggerButton =
    viewChild<ElementRef<HTMLButtonElement>>('triggerButton');
  readonly themeService = inject(ThemeService);

  /** "All Topic Quizzes" was chosen: the page scrolls to its quiz list. */
  readonly browseAll = output<void>();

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
          label: $localize`Appearance`,
          icon: 'palette'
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

  /** "Light" or "Dark": the current appearance, shown beside the label. */
  readonly appearanceLabel = computed(() =>
    this.themeService.isDark() ? $localize`Dark` : $localize`Light`
  );

  constructor() {
    // Closing after navigation: any completed navigation closes the panel.
    // (Focus is not moved: each page puts focus on its own heading.)
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed()
      )
      .subscribe(() => this.isOpen.set(false));
  }

  toggle(): void {
    this.isOpen.update((open) => !open);
  }

  /** Is `route` the page the user is on? Exact match: /interview is not current on /interview/history. */
  isCurrentPage(item: MenuItem): boolean {
    if (item.kind === 'link') return this.currentPath() === item.route;
    return item.id === 'browse-all' && this.currentPath() === QUIZ_LIST_ROUTE;
  }

  /**
   * The ONE phrase spoken for an entry: its label, plus the current appearance for "Appearance" ("Appearance, Dark"), so the value the
   * sighted user sees is also announced. It is the text of the entry's exposed-text node (see the template).
   */
  spokenTextOf(item: MenuItem): string {
    return item.id === 'appearance'
      ? $localize`${item.label}, ${this.appearanceLabel()}`
      : item.label;
  }

  /** A link was chosen. Navigation closes the panel too; this covers choosing the page already shown. */
  onLinkChosen(): void {
    this.isOpen.set(false);
  }

  onActionChosen(action: MenuAction): void {
    if (action.id === 'browse-all') {
      this.isOpen.set(false);
      this.browseAll.emit();
      return;
    }
    // Appearance switches the theme and stays open so the change is visible.
    this.themeService.toggle();
  }

  closeAndRestoreFocus(): void {
    if (!this.isOpen()) return;
    this.isOpen.set(false);
    this.triggerButton()?.nativeElement.focus();
  }

  closeWhenClickedOutside(event: Event): void {
    if (!this.isOpen()) return;
    if (!this.hostElement.nativeElement.contains(event.target as Node)) {
      this.isOpen.set(false);
    }
  }

  private pathOf(url: string): string {
    return url.split(/[?#]/)[0] ?? '';
  }
}
