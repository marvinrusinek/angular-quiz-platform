import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  ViewEncapsulation,
  afterNextRender,
  inject
} from '@angular/core';
import { RouterLink } from '@angular/router';

import { scrollToTopOnEntry } from '@shared/utils/scroll-to-top-on-entry';
import { InterviewTopicTrendsService } from '@shared/services/features/interview/interview-topic-trends.service';
import { InterviewTopicTrendsComponent } from '../../../components/interview/interview-topic-trends/interview-topic-trends.component';
import { ThemeToggleComponent } from '../../../components/theme-toggle/theme-toggle.component';

/**
 * Topic Trends: the dedicated page at /interview/trends (lazy-loaded). It
 * hosts the shared topic-trends component and reuses
 * InterviewTopicTrendsService for every calculation. The component renders
 * immediately: the route is already a lazy chunk, so the idle @defer that
 * served the section embedded at the bottom of Interview History is gone.
 *
 * After route navigation the page's h1 is focused once (tabindex="-1").
 */
@Component({
  selector: 'codelab-interview-topic-trends-page',
  standalone: true,
  imports: [RouterLink, ThemeToggleComponent, InterviewTopicTrendsComponent],
  templateUrl: './interview-topic-trends-page.component.html',
  styleUrls: ['../interview-insight-page/interview-insight-page.scss'],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class InterviewTopicTrendsPageComponent {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly topicTrends = inject(InterviewTopicTrendsService).trends;

  constructor() {
    // Open at the top (a Back/Forward return keeps the browser's own position); registered before the heading focus below.
    scrollToTopOnEntry();
    afterNextRender(() => {
      this.host.nativeElement
        .querySelector<HTMLElement>('#topic-trends-heading')
        ?.focus();
    });
  }
}
