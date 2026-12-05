import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  input,
  output,
  signal,
  ViewEncapsulation
} from '@angular/core';

/** An ellipsis stands for the questions `from..to` (0-based, inclusive) that the window leaves out; it is a button that reveals them. */
type PaginatorItem =
  | { kind: 'page'; index: number }
  | { kind: 'ellipsis'; key: string; from: number; to: number };

/**
 * Compact numeric pagination for Interview Mode — a windowed alternative to the
 * topic-quiz question dots (which would be excessive at 20–30 questions). Reuses
 * the shared navigation index (driven by the parent); it is purely
 * presentational. Desktop shows `Prev 1 … 6 7 8 9 10 … 20 Next`; a narrow
 * viewport collapses to `Prev  Question X of Y  Next` (CSS-toggled).
 *
 * Answered/unanswered is conveyed by a filled background AND the accessible
 * label — never by color alone. Marked-for-review adds an independent corner
 * marker + label suffix, which can combine with answered/current freely
 * (a question can be answered AND marked). Nothing here ever reveals
 * correctness.
 */
@Component({
  selector: 'aqp-interview-paginator',
  standalone: true,
  imports: [],
  templateUrl: './interview-paginator.component.html',
  styleUrls: ['./interview-paginator.component.scss'],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class InterviewPaginatorComponent {
  readonly total = input.required<number>();
  readonly currentIndex = input.required<number>(); // 0-based
  readonly answered = input<ReadonlySet<number>>(new Set()); // 0-based indices
  /** Mark-for-Review state. Independent of `answered` — never overlaps it structurally. */
  readonly marked = input<ReadonlySet<number>>(new Set()); // 0-based indices

  /**
   * Blocks EVERY navigation path — Prev, Next, the numeric pages and the gaps alike — and ONLY while the current question has a
   * pending or failed save, so leaving it would strand an answer the backend has not accepted. Nothing about a question's status
   * (answered, unanswered, skipped, marked, visited or not) ever blocks navigation: every question is always reachable.
   */
  readonly disabled = input<boolean>(false);

  // Emits the 0-based target index to navigate to.
  readonly select = output<number>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);

  /** A gap the user opened, valid only for the question it was opened on (moving to another question closes it again). */
  private readonly opened = signal<{
    from: number;
    to: number;
    at: number;
  } | null>(null);

  // First, last, and a ±2 window around the current question, with a button for
  // any omitted gap. Example (Q8 of 20): 1 … 6 7 8 9 10 … 20. Opening a gap lists its questions in place.
  readonly items = computed<PaginatorItem[]>(() => {
    const total = this.total();
    const current = this.currentIndex();
    if (total <= 0) return [];
    const open = this.opened();
    const openGap = open && open.at === current ? open : null;

    const show = new Set<number>([0, total - 1]);
    for (let d = -2; d <= 2; d++) {
      const i = current + d;
      if (i >= 0 && i < total) show.add(i);
    }

    const sorted = [...show].sort((a, b) => a - b);
    const items: PaginatorItem[] = [];
    let prev = -1;
    for (const idx of sorted) {
      if (prev >= 0 && idx - prev > 1) {
        const from = prev + 1;
        const to = idx - 1;
        if (openGap && openGap.from === from && openGap.to === to) {
          for (let i = from; i <= to; i++)
            items.push({ kind: 'page', index: i });
        } else {
          items.push({ kind: 'ellipsis', key: `e${from}-${to}`, from, to });
        }
      }
      items.push({ kind: 'page', index: idx });
      prev = idx;
    }
    return items;
  });

  readonly atStart = computed(() => this.currentIndex() <= 0);
  readonly atEnd = computed(() => this.currentIndex() >= this.total() - 1);

  isCurrent(index: number): boolean {
    return index === this.currentIndex();
  }

  isAnswered(index: number): boolean {
    return this.answered().has(index);
  }

  isMarked(index: number): boolean {
    return this.marked().has(index);
  }

  /** "Show questions 4 to 7" (or "Show question 4" for a single hidden question). */
  gapLabel(item: { from: number; to: number }): string {
    return item.from === item.to
      ? $localize`Show question ${item.from + 1}`
      : $localize`Show questions ${item.from + 1} to ${item.to + 1}`;
  }

  /** Reveal a gap's questions and move focus to the first of them (the gap button is replaced by the numbers). */
  openGap(item: { from: number; to: number }): void {
    if (this.disabled()) return;
    this.opened.set({ from: item.from, to: item.to, at: this.currentIndex() });
    afterNextRender(
      () =>
        this.host.nativeElement
          .querySelector<HTMLElement>(`button[data-index="${item.from}"]`)
          ?.focus(),
      { injector: this.injector }
    );
  }

  pageLabel(index: number): string {
    const answered = this.isAnswered(index) ? ', answered' : ', not answered';
    const marked = this.isMarked(index) ? ', marked for review' : '';
    return `Go to question ${index + 1}${answered}${marked}`;
  }

  goPrevious(): void {
    if (this.disabled() || this.atStart()) return;
    this.select.emit(this.currentIndex() - 1);
  }

  goNext(): void {
    // Guarded as well as [disabled] so a programmatic/synthetic click can't
    // bypass the save gate.
    if (this.disabled() || this.atEnd()) return;
    this.select.emit(this.currentIndex() + 1);
  }

  /** Numeric page jump. Blocked by the same save gate as Prev/Next. */
  goTo(index: number): void {
    if (this.disabled()) return;
    this.select.emit(index);
  }
}
