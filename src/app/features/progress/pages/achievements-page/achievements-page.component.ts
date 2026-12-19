import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnInit,
  DestroyRef,
  afterNextRender,
  computed,
  effect,
  inject,
  untracked,
  viewChild
} from '@angular/core';
import { RouterLink } from '@angular/router';

import { AchievementsCatalogComponent } from '../../../topic-quiz/results/components/achievements-catalog/achievements-catalog.component';
import { ThemeToggleComponent } from '../../../../components/theme-toggle/theme-toggle.component';
import { AchievementService } from '@features/progress/services/achievements/achievement.service';
import { SK_QUIZ_ACHIEVEMENTS } from '@shared/constants/session-keys';
import type { EarnedAchievement } from '@shared/models/achievement.model';
import { readLocalJson } from '@shared/utils/local-storage';
import { swallow } from '@shared/utils/error-logging';
import { celebrateAchievement, newlyEarned, readWatermark, writeWatermark } from './achievement-celebration';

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

  /** TODO #78: the "Good Job!" celebration image, moved here from the Results Score Analysis. */
  readonly CELEBRATION_IMAGE =
    'https://raw.githubusercontent.com/marvinrusinek/angular-9-quiz-app/master/src/assets/images/congratulations.jpg';
  private readonly celebrationImg = viewChild<ElementRef<HTMLElement>>('celebrationImg');
  private cancelCelebration: (() => void) | null = null;

  /**
   * The achievements unlocked since the last celebration (a snapshot at page creation, from the EXISTING earned records; nothing is earned or recorded here). The watermark
   * is advanced at once, so a refresh or a later visit does not replay it, and previously earned achievements never celebrate. Null when there is nothing new.
   */
  readonly newlyUnlockedNames: string[] | null = this.computeNewlyUnlocked();

  constructor() {
    // The celebration's GSAP entrance: once, for the achievements unlocked since the last visit. Reduced motion shows it still (no animation).
    effect(() => {
      const el = this.celebrationImg()?.nativeElement;
      if (!el) return;
      untracked(() => {
        if (
          typeof window === 'undefined' ||
          !window.matchMedia ||
          window.matchMedia('(prefers-reduced-motion: reduce)').matches
        )
          return;
        this.cancelCelebration?.();
        this.cancelCelebration = celebrateAchievement(
          el,
          import('gsap').then((m) => m.gsap).catch(() => null)
        );
      });
    });
    inject(DestroyRef).onDestroy(() => this.cancelCelebration?.());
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

  private computeNewlyUnlocked(): string[] | null {
    try {
      const records = readLocalJson<EarnedAchievement[]>(SK_QUIZ_ACHIEVEMENTS, []);
      if (!Array.isArray(records) || records.length === 0) return null; // nothing earned: nothing is read or written
      const fresh = newlyEarned(records, readWatermark());
      // everything earned so far has now had its chance to celebrate (never earlier than the newest earned record, so a skewed clock cannot replay it)
      const newest = Math.max(Date.now(), ...records.map((r) => Date.parse(r.earnedAt) || 0));
      writeWatermark(new Date(newest).toISOString());
      if (fresh.length === 0) return null;
      const names = new Map(this.achievementService.catalog().map((a) => [a.id, a.name]));
      return fresh.map((r) => names.get(r.id) ?? r.id);
    } catch (error: unknown) {
      swallow('achievements-page#celebration', error);
      return null;
    }
  }
}
