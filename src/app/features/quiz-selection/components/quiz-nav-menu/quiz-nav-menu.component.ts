import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  output,
  viewChild
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { Menu, MenuItem as NgMenuItem, MenuTrigger } from '@angular/aria/menu';
import { MatIconModule } from '@angular/material/icon';
import { filter, map } from 'rxjs';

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
 * The Quiz Selection menu, built on the Angular Aria menu (PROTOTYPE): ngMenuTrigger on the button, ngMenu on the panel
 * (role="menu"), ngMenuItem on every entry (role="menuitem"). The library owns opening (click, Enter, Space, Arrow keys), the
 * roving focus between entries (arrows, Home, End), Escape with focus restored to the button, and closing when focus leaves; this
 * component has no key or focus code of its own.
 *
 * Every entry points at a route that exists; links stay native anchors (the router and the browser navigate). "All Topic Quizzes"
 * and "Appearance" act on the current page, so they are buttons. The sections are named groups.
 */
@Component({
  selector: 'aqp-quiz-nav-menu',
  standalone: true,
  imports: [MatIconModule, RouterLink, MenuTrigger, Menu, NgMenuItem],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './quiz-nav-menu.component.html',
  styleUrl: './quiz-nav-menu.component.scss'
})
export class QuizNavMenuComponent {
  private readonly router = inject(Router);
  private readonly menuTrigger = viewChild(MenuTrigger);
  readonly themeService = inject(ThemeService);

  /** "All Topic Quizzes" was chosen: the page scrolls to its quiz list. */
  readonly browseAll = output<void>();

  /** Whether the menu is open: the Angular Aria trigger owns this state (open, close, Escape and focus restoration). */
  readonly isOpen = computed(() => this.menuTrigger()?.expanded() ?? false);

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

  /** Is `route` the page the user is on? Exact match: /interview is not current on /interview/history. */
  isCurrentPage(item: MenuItem): boolean {
    if (item.kind === 'link') return this.currentPath() === item.route;
    return item.id === 'browse-all' && this.currentPath() === QUIZ_LIST_ROUTE;
  }

  /**
   * An entry was selected, by mouse, Enter or Space. The Angular Aria menu handles those itself (the browser's native activation of the
   * anchor or button does not run for Enter and Space) and then closes the menu and restores focus, so every entry acts here: a LINK is
   * followed through the router (a mouse click also navigates through the anchor's own routerLink, and a repeated navigation to the
   * same URL is ignored), and the two buttons run their action.
   */
  onItemSelected(entryId: string): void {
    const entry = this.sections
      .flatMap((section) => section.items)
      .find((item) => item.id === entryId);
    if (!entry) return;
    if (entry.kind === 'link') {
      void this.router.navigateByUrl(entry.route);
    } else if (entry.id === 'browse-all') {
      this.browseAll.emit();
    } else {
      this.themeService.toggle();
    }
  }

  private pathOf(url: string): string {
    return url.split(/[?#]/)[0] ?? '';
  }
}
