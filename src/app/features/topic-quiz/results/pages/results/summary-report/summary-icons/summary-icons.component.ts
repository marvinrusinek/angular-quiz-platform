import { FocusMonitor } from '@angular/cdk/a11y';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input
} from '@angular/core';

import { Quiz, QuizMetadata } from '@shared/models';
import { emailShareHref, X_LOGO_PATH, xShareHref } from '@shared/utils/share-links';

@Component({
  selector: 'aqp-summary-icons',
  standalone: true,
  imports: [],
  templateUrl: './summary-icons.component.html',
  styleUrls: ['./summary-icons.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SummaryIconsComponent {
  private readonly focusMonitor = inject(FocusMonitor);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  constructor() {
    // Focus ORIGIN: CDK FocusMonitor (already in the app via Angular Material) tags a link with cdk-keyboard-focused only when focus
    // arrives from a keyboard event (Tab / Shift+Tab). Focus set programmatically (e.g. by assistive technology while it reads)
    // is tagged cdk-program-focused and gets no extra app outline, so it does not compete with the screen reader's own highlight.
    const links = (): HTMLAnchorElement[] =>
      Array.from(this.host.nativeElement.querySelectorAll('a'));
    afterNextRender(() =>
      links().forEach((a) => this.focusMonitor.monitor(a, false))
    );
    inject(DestroyRef).onDestroy(() =>
      links().forEach((a) => this.focusMonitor.stopMonitoring(a))
    );
  }

  // ── inputs ──────────────────────────────────────────────────────
  readonly quiz = input<Quiz | null>(null);
  readonly quizMetadata = input<Partial<QuizMetadata> | null>(null);
  readonly quizPercentage = input(0);
  readonly shareUrl = input('');

  // ── remaining variables ─────────────────────────────────────────
  // TODO #79: the links come from the shared share-links helpers (also used by the bottom Share buttons).
  readonly mailtoHref = computed<string>(() => emailShareHref(this.getShareValues()));

  readonly twitterHref = computed<string>(() => xShareHref(this.getShareValues()));
  readonly X_LOGO_PATH = X_LOGO_PATH;

  // Print the results. This replaces an href="javascript:window.print()" URL.
  // A `javascript:` URL is a hard blocker for any Content-Security-Policy (it
  // only runs under script-src 'unsafe-inline'), so moving it to a click handler
  // is what makes a strict script-src possible. Behaviour is identical, and the
  // anchor keeps its href so it stays keyboard-focusable and Enter-activatable.
  onPrint(event: Event): void {
    event.preventDefault();
    window.print();
  }

  private getShareValues(): {
    percentage: number;
    milestone: string;
    shareUrl: string;
  } {
    const percentageSource =
      this.quizMetadata()?.percentage ?? this.quizPercentage();

    return {
      percentage: Number.isFinite(percentageSource) ? percentageSource : 0,
      milestone: this.quiz()?.milestone ?? '',
      shareUrl: this.shareUrl() ?? ''
    };
  }
}
