import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnInit,
  afterNextRender,
  computed,
  inject,
  viewChild
} from '@angular/core';
import { RouterLink } from '@angular/router';

import { AchievementsCatalogComponent } from '../../../topic-quiz/results/components/achievements-catalog/achievements-catalog.component';
import { ThemeToggleComponent } from '../../../../components/theme-toggle/theme-toggle.component';
import { AchievementService } from '@features/progress/services/achievements/achievement.service';
import { swallow } from '@shared/utils/error-logging';

/**
 * Achievements: the full catalog on its own page, reachable from the Quiz
 * Selection menu.
 *
 * It reuses AchievementsCatalogComponent exactly as the Results screen does
 * (that component and the Results page are untouched) and reads the same
 * AchievementService.catalog(), so what is earned here is what Results shows.
 * Read-only: visiting this page earns nothing and writes no storage. Like
 * Your Progress it has no guard; a user with nothing earned sees every
 * achievement as locked.
 */
@Component({
  selector: 'aqp-achievements-page',
  standalone: true,
  imports: [RouterLink, ThemeToggleComponent, AchievementsCatalogComponent],
  templateUrl: './achievements-page.component.html',
  styleUrl: './achievements-page.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AchievementsPageComponent implements OnInit {
  private readonly achievementService = inject(AchievementService);

  /** The page heading: the focus target on route entry. */
  private readonly pageHeading =
    viewChild<ElementRef<HTMLElement>>('pageHeading');

  /** Every achievement with its earned or locked state. */
  readonly achievements = computed(() => this.achievementService.catalog());

  constructor() {
    // Same route-entry convention as Your Progress: start at the page heading
    // instead of on <body>. preventScroll: ngOnInit already scrolled to the top.
    afterNextRender(() =>
      this.pageHeading()?.nativeElement.focus({ preventScroll: true })
    );
  }

  ngOnInit(): void {
    try {
      window.scrollTo({ top: 0, left: 0 });
    } catch (error: unknown) {
      // Non-fatal in non-browser test environments.
      swallow('achievements-page#scrollTop', error);
    }
  }
}
