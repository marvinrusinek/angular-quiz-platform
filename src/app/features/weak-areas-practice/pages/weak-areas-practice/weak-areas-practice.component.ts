import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  Injector,
  viewChild,
  ViewEncapsulation
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { PracticeSessionService } from '@features/weak-areas-practice/services/practice-session.service';
import { PracticeOptionsComponent } from '../../components/practice-options/practice-options.component';
import { PracticeVerdictService } from '@features/weak-areas-practice/services/practice-verdict.service';
import { TopicQuizMetadataService } from '@shared/services/api/topic-quiz-metadata.service';
import { capitalizeLead } from '@shared/utils/capitalize-lead';
import { ThemeToggleComponent } from '../../../../components/theme-toggle/theme-toggle.component';
import { ScrollDownIndicatorComponent } from '../../../../components/scroll-down-indicator/scroll-down-indicator.component';
import { IntroExposedTextDirective } from '../../../../directives/intro-exposed-text.directive';
import { CodeSnippetComponent } from '../../../../components/code-snippet/code-snippet.component';
import { scrollToTopOnEntry } from '@shared/utils/scroll-to-top-on-entry';

/**
 * Weak Areas Practice session — a THIN container.
 *
 * It deliberately does not reuse QuizComponent: that component owns the topic
 * quiz's load/navigation/timer lifecycle, and driving a dynamically generated,
 * untimed session through it would put the normal quiz flow at risk. Instead the
 * session state lives in PracticeSessionService and this container renders it
 * with PracticeOptionsComponent.
 *
 * Practice is a LEARNING mode: untimed, with the source topic labelled on every
 * question. Feedback and navigation follow the VERIFIED topic-quiz rules exactly
 * (see practice-scoring.ts) — Interview Mode's deferred policy is never engaged,
 * and no new selection or scoring semantics are introduced.
 */
@Component({
  selector: 'aqp-weak-areas-practice',
  standalone: true,
  imports: [
    RouterLink,
    PracticeOptionsComponent,
    ThemeToggleComponent,
    ScrollDownIndicatorComponent,
    IntroExposedTextDirective,
    CodeSnippetComponent
  ],
  templateUrl: './weak-areas-practice.component.html',
  styleUrls: ['./weak-areas-practice.component.scss'],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(window:keydown)': 'onGlobalKey($event)' }
})
export class WeakAreasPracticeComponent {
  private readonly session = inject(PracticeSessionService);
  private readonly router = inject(Router);

  private readonly heading = viewChild<ElementRef<HTMLElement>>('heading');
  /** The button that moves on: Next, or Finish Practice on the last question (only one of them exists at a time). */
  private readonly advanceButton =
    viewChild<ElementRef<HTMLButtonElement>>('advanceButton');
  private readonly injector = inject(Injector);

  readonly total = this.session.total;
  private readonly verdicts = inject(PracticeVerdictService);
  private readonly metadataApi = inject(TopicQuizMetadataService);

  readonly currentIndex = this.session.currentIndex;
  readonly currentQuestion = this.session.currentQuestion;
  readonly answersByIndex = this.session.answersByIndex;
  readonly answeredCount = this.session.answeredCount;
  readonly allAnswered = this.session.allAnswered;
  readonly canGoPrevious = this.session.canGoPrevious;
  readonly canGoNext = this.session.canGoNext;
  readonly canSubmit = this.session.canSubmit;
  readonly isLastQuestion = this.session.isLastQuestion;
  readonly isCurrentAnswered = this.session.isCurrentAnswered;
  readonly isCurrentResolved = this.session.isCurrentResolved;
  readonly isCurrentMultiAnswer = this.session.isCurrentMultiAnswer;
  readonly currentSelection = this.session.currentSelection;

  readonly displayNumber = computed(() => this.currentIndex() + 1);

  /** Human-readable source topic for the current question. Never colour alone. */
  readonly currentTopicName = computed(() => {
    const sourceQuizId = this.currentQuestion()?.sourceQuizId;
    if (!sourceQuizId) return '';
    // FROM /quizzes. "Topic name" and the catalogue's `milestone` are the same
    // field — topicId IS the quizId — so this is a metadata lookup, not a bank
    // read. Falls back to the id exactly as before if metadata is not in yet.
    this.metadataApi.milestoneByQuiz(); // track so the label fills in on load
    return this.metadataApi.milestoneFor(sourceQuizId);
  });

  /**
   * The FET, revealed on the SAME rule as the topic quiz: only once the question
   * is RESOLVED — the correct option for single/true-false, the complete correct
   * set for multi-answer. A wrong or partial selection never reveals it.
   * Explanations for questions the user got wrong are available afterwards in
   * Practice Results → Answer Review.
   */
  readonly explanation = computed(() => {
    if (!this.isCurrentResolved()) return '';
    const question = this.currentQuestion();
    if (!question?.sourceQuizId) return '';
    // The explanation is released BY THE SERVER with the reveal. API-sourced
    // questions carry none of their own — it is answer-key material, and the
    // /check response is the only thing entitled to hand it over. Stored explanations are written to follow
    // "Option N is correct because ...", so many open in lowercase; shown on its own it starts with a capital.
    return capitalizeLead(
      this.verdicts.verdictFor(
        question.sourceQuizId,
        question.questionText ?? ''
      ).explanation
    );
  });

  /** The topic as ONE spoken phrase: "Topic: RxJS". */
  readonly topicSpoken = computed(
    () => $localize`Topic: ${this.currentTopicName()}`
  );

  /**
   * Focus follows a SUCCESSFUL resolution to the button that moves on, so a keyboard / screen-reader user lands on "Next" (or
   * "Finish Practice") right after the last correct answer instead of tabbing there. It is a hand-off only: nothing advances.
   *
   * Practice is a learning mode that reveals correctness anyway, so this is safe here; Interview Mode must never do it (it would
   * disclose whether an answer is right). Same identity-latch pattern the Topic Quiz uses for its arrival focus:
   *  - `isCurrentResolved` is the SERVER's verdict (POST /check): a pending or failed validation, a partial multi-answer set and a
   *    wrong pick are all unresolved, so none of them moves focus and feedback / the explanation stay where the user is;
   *  - the destination must be enabled, and focus is applied in the render hook (afterNextRender) after the feedback and the enabled
   *    button are in the DOM; no timer;
   *  - the resolution must be SEEN HAPPENING on this visit (the question was unresolved first), so arriving on an already resolved
   *    question (Previous / Next revisit, refresh) never steals focus;
   *  - once per resolution: the latch is set when focus is handed over, so later renders and unrelated state changes never repeat it.
   */
  private unresolvedVisitIndex: number | null = null;
  private focusedForResolutionIndex: number | null = null;
  private readonly focusAdvanceOnResolution = effect(() => {
    const index = this.currentIndex();
    const resolved = this.isCurrentResolved();
    const enabled = this.isLastQuestion() ? this.canSubmit() : this.canGoNext();
    if (!resolved) {
      this.unresolvedVisitIndex = index;
      return;
    }
    if (this.unresolvedVisitIndex !== index) return; // already resolved on arrival: a revisit, never steal focus
    if (!enabled || this.focusedForResolutionIndex === index) return;
    this.unresolvedVisitIndex = null;
    this.focusedForResolutionIndex = index;
    afterNextRender(
      () => {
        const button = this.advanceButton()?.nativeElement;
        if (button && !button.disabled) button.focus();
      },
      { injector: this.injector }
    );
  });

  constructor() {
    // Open at the top (a Back/Forward return keeps the browser's own position). Registered before the heading focus below.
    scrollToTopOnEntry();
    // Move focus to the practice heading after navigation so keyboard and screen reader users land on the session rather than
    // mid-page. preventScroll: the focus moves the cursor only; the page stays where the entry scroll put it.
    afterNextRender(() =>
      this.heading()?.nativeElement.focus({ preventScroll: true })
    );
  }

  /**
   * Record the selection, then ask the SERVER whether it is right.
   *
   * The check is fired on every selection change, which is what keeps a wrong
   * pick marked immediately and a completed multi-answer set resolving on the
   * click that completes it. A failed check leaves the question unresolved
   * rather than guessing — there is no local answer key to fall back on.
   */
  onSelectionChange(optionIds: number[]): void {
    const index = this.currentIndex();
    this.session.select(index, optionIds);

    const question = this.currentQuestion();
    const quizId = question?.sourceQuizId;
    if (!question || !quizId) return;

    const selectedTexts = (question.options ?? [])
      .filter(
        (option) =>
          option.optionId != null && optionIds.includes(option.optionId)
      )
      .map((option) => option.text ?? '')
      .filter((text) => text.length > 0);

    if (selectedTexts.length === 0) return;

    this.verdicts
      .check(quizId, question.questionText ?? '', selectedTexts)
      .subscribe({
        error: () => {
          /* verdict marked errored; UI stays neutral */
        }
      });
  }

  /** Correct option texts the server released for the current question. */
  readonly revealedCorrectTexts = computed<readonly string[]>(() => {
    const question = this.currentQuestion();
    if (!question?.sourceQuizId) return [];
    return this.verdicts.verdictFor(
      question.sourceQuizId,
      question.questionText ?? ''
    ).correctTexts;
  });

  /** Picked option texts the server judged wrong. Never unpicked options. */
  readonly knownIncorrectTexts = computed<readonly string[]>(() => {
    const question = this.currentQuestion();
    if (!question?.sourceQuizId) return [];
    const verdict = this.verdicts.verdictFor(
      question.sourceQuizId,
      question.questionText ?? ''
    );
    const wrong: string[] = [];
    for (const option of question.options ?? []) {
      const text = option.text ?? '';
      if (!text) continue;
      if (verdict.selectedVerdicts.get(normalizeText(text)) === false)
        wrong.push(text);
    }
    return wrong;
  });

  previous(): void {
    this.session.previous();
  }

  next(): void {
    this.session.next();
  }

  /** Score the session and move to Results. Same gate as the visible button. */
  async submit(): Promise<void> {
    if (!this.canSubmit()) return;
    this.session.submit();
    await this.router.navigate(['/practice/results']);
  }

  /**
   * Keyboard navigation, matching the interview session's shortcuts. Ignored
   * while the user is typing in a field.
   *
   * ArrowRight calls the SAME session.next() the Next button calls, so it obeys
   * the identical gate — a partial multi-answer cannot be skipped with the
   * keyboard. It deliberately does NOT submit; ending the session stays an
   * explicit click.
   */
  onGlobalKey(event: KeyboardEvent): void {
    const target = event.target as HTMLElement | null;
    if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
    if (event.key === 'ArrowLeft') {
      this.previous();
    } else if (event.key === 'ArrowRight') {
      this.next();
    }
  }

  /**
   * Leaves the session and drops it. `replaceUrl` keeps the abandoned session
   * out of the history entry the user would return to with browser Back.
   */
  async backToQuizzes(): Promise<void> {
    this.session.clear();
    await this.router.navigate(['/quiz'], { replaceUrl: true });
  }
}

/** Matches the server's canonicalization closely enough to compare texts. */
function normalizeText(text: string | null | undefined): string {
  return (text ?? '')
    .normalize('NFC')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
}
