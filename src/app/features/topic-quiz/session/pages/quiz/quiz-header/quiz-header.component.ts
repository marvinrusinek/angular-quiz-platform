import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  viewChild
} from '@angular/core';
import { Router } from '@angular/router';
import { IMAGE_LOADER, NgOptimizedImage } from '@angular/common';
import { responsiveImageLoader } from '@shared/utils/responsive-image';
import { MatCardModule } from '@angular/material/card';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';

import { KeyboardShortcutsDialogComponent } from '../../../../../../components/dialogs/keyboard-shortcuts-dialog/keyboard-shortcuts-dialog.component';
import { ThemeToggleComponent } from '../../../../../../components/theme-toggle/theme-toggle.component';

import { TopicQuizMetadataService } from '@shared/services/api/topic-quiz-metadata.service';
import { QuizService } from '@features/topic-quiz/session/data/quiz.service';

@Component({
  selector: 'aqp-quiz-header',
  standalone: true,
  imports: [
    NgOptimizedImage,
    MatCardModule,
    MatIconModule,
    MatTooltipModule,
    ThemeToggleComponent
  ],
  // The header logo 330 px thumbnail (shared/utils/responsive-image.ts). Provided per component, not globally.
  providers: [{ provide: IMAGE_LOADER, useValue: responsiveImageLoader }],
  templateUrl: './quiz-header.component.html',
  styleUrls: ['./quiz-header.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class QuizHeaderComponent {
  // ── injects ─────────────────────────────────────────────────────
  private readonly metadataApi = inject(TopicQuizMetadataService);
  private readonly quizService = inject(QuizService);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);
  private readonly logoLink =
    viewChild.required<ElementRef<HTMLButtonElement>>('quizLogo');

  // ── remaining variables ─────────────────────────────────────────
  // S6i: metadata-only — the only field the template reads is `.milestone`,
  // so this carries a narrow `{ milestone }` shape rather than a full Quiz.
  // `questionCountByQuiz` is populated for EVERY known quiz (even a null
  // count), so `.has(quizId)` is the "is this quiz known yet" gate — the
  // same existence check the S6i-migrated Introduction page uses.
  readonly currentQuiz = computed<{ milestone: string } | null>(() => {
    const quizId = this.quizService.quizId;
    if (!quizId || !this.metadataApi.questionCountByQuiz().has(quizId))
      return null;
    return { milestone: this.metadataApi.milestoneFor(quizId) };
  });

  // Moves focus to the logo button. Returns whether the button really holds focus afterwards, so the caller can tell a
  // successful arrival from a failed attempt instead of assuming success.
  focusLogo(): boolean {
    const logo = this.logoLink().nativeElement;
    logo.focus();
    return logo.ownerDocument.activeElement === logo;
  }

  // The logo is a native button that returns to Quiz Selection.
  goToSelection(): void {
    void this.router.navigate(['/select']);
  }

  // Open the presentational keyboard-shortcuts dialog. ariaLabelledBy /
  // ariaDescribedBy point at the ids in the dialog template; width + maxWidth
  // keep it responsive on mobile.
  openKeyboardShortcuts(): void {
    this.dialog.open(KeyboardShortcutsDialogComponent, {
      panelClass: 'keyboard-shortcuts-dialog',
      width: '90vw',
      maxWidth: '460px',
      // Narrator: the CDK focuses the dialog heading (tabindex -1) instead of the container, and the dialog is named by that heading
      // only (the subtitle is read in reading order, not announced a second time as a description); see KeyboardShortcutsDialogComponent.
      autoFocus: 'first-heading',
      restoreFocus: true,
      ariaLabelledBy: 'ksd-title'
    });
  }
}
